"use strict";
/**
 * Apple Home Test 0.3.0 (03.10.2026) – eigene HomeKit-Bridge (hap-nodejs, kein Homebridge) als Integration der Remote 3.
 * Auftrag: ../APPLE_HOME_AUFTRAG.md · Anleitung: README.md · Code erklärt: CODE_ERKLAERT.md · Versionen: VERSIONEN.md
 *
 * Apple Home sieht:
 *  - Home-Schalter {n, name} ↔ gleichnamige Schalter auf der Remote; pro Schalter Aktionen (Box-Taste, Makro, Aktivität),
 *    „Folgt Aktivität“, „Taster“ (geht nach 1 s aus, für Szenen)
 *  - nur mit TV: Schalter „TV“: Ein = Play, Aus = Pause (ADB zur Box); zeigt den echten Zustand von TV
 *  - 0.3.0 TV → Apple Home (liest die Anzeige des TV-Plugins über die Live-Verbindung der Remote):
 *    Tasten „Werbung beginnt/vorbei“, „Pflicht-Werbung beginnt“, „TV Pause“, „Film läuft“,
 *    Sensoren „Werbung läuft“, „TV pausiert“
 *  - 0.3.0 Funktionen der Remote (für alle, Auswahl im Konfigurator): Schalter und Aktivitäten mit Zustand, Knöpfe,
 *    Makros und TV-Guide als Taster – aus allen Integrationen (z. B. Auto-Skip, „Werbung jetzt überspringen“ von TV)
 *  - TV ist ein Zusatz (cfg.tvOn): nur wer das TV-Plugin hat, bekommt Tasten/Sensoren/Box-Tasten (Wunsch
 *    User 03.10.: „praktisch niemand hat TV“ → das Plugin muss auch ohne TV nützlich sein)
 * Alles in den 12 Sprachen der Remote (src/i18n.js). Konfigurator: http://<Remote>:9561/ · Protokoll: /log
 * Updates per Selbst-Update (driver.js = Loader) oder ab Firmware 2.9.3 per Hochladen mit „Installierte Integration aktualisieren“; Löschen + neu hochladen löscht den Konfig-Ordner = Kopplung.
 */
// Der von der Remote gestartete Prozess wird zur Überwachung, das Plugin läuft als Kind (Neustart nach Update)
if (require("./src/supervisor").takeOver()) return;
const fs = require("fs");
const path = require("path");
const util = require("util");
const crypto = require("crypto");
const uc = require("@unfoldedcircle/integration-api");
const hap = require("hap-nodejs");
const updater = require("./src/updater");
const altkonfig = require("./src/altkonfig");
const remote = require("./src/remoteapi");
const i18n = require("./src/i18n");
const { Live } = require("./src/live");
const { stromsparen } = require("./src/stromsparen"); // 0.9.7: gemeinsamer Stromspar-Baustein 1.1 (unverändert übernommen)
const { RESTART_CODE } = require("./src/supervisor");

const info = JSON.parse(fs.readFileSync(path.join(__dirname, "driver.json"), "utf8"));
const DIR = process.env.UC_CONFIG_HOME || process.env.HOME || __dirname;
const T0 = Date.now();
// 0.9.12: Ports per Umgebungsvariable einstellbar (Tests parallel zu anderen Diensten); auf der Remote immer die Standardwerte
const WEB_PORT = +process.env.HB_WEB_PORT || 9561;
const HAP_PORT = +process.env.HB_HAP_PORT || 51826;
const TVBOX_PORT = +process.env.TVBOX_PORT || 9556; // TV-Box-Integration: /now, /info, /taste

// ---------- Protokoll (Datei im Konfig-Ordner, übersteht Neustarts) ----------
const LOGFILE = path.join(DIR, "applehome.log");
function log(...a) {
  const line = new Date().toISOString() + " " + a.map((x) => (typeof x === "string" ? x : util.inspect(x, { depth: 3, breakLength: 200 }))).join(" ");
  // 0.9.31: Beim Abräumen durch den Kern ist die Ausgabe schon zu – ein Schreibfehler darf uns nicht beenden
  // (Absturz 11.11. 21:35 „write EPIPE“). Nur genau diese Fälle, jeder andere Fehler fliegt weiter.
  try { console.log(line); } catch (e) { if (e?.code !== "EPIPE" && e?.code !== "EBADF") throw e; }
  try {
    if (fs.existsSync(LOGFILE) && fs.statSync(LOGFILE).size > 512 * 1024) fs.renameSync(LOGFILE, LOGFILE + ".1");
    fs.appendFileSync(LOGFILE, line + "\n");
  } catch { /* Log darf nie stören */ }
}
process.on("uncaughtException", (e) => { log("ABSTURZ:", e?.stack || e); process.exit(1); });
process.on("unhandledRejection", (e) => log("Unbehandelter Fehler:", e?.stack || e));

// ---------- Einstellungen + Kopplungsdaten (im Konfig-Ordner → überstehen Updates) ----------
const CFGFILE = path.join(DIR, "applehome-test.json");
const BAD_PINS = new Set(["00000000", "11111111", "22222222", "33333333", "44444444", "55555555", "66666666",
  "77777777", "88888888", "99999999", "12345678", "87654321"]); // von Apple verboten
function newPin() {
  let d;
  do { d = String(crypto.randomInt(0, 1e8)).padStart(8, "0"); } while (BAD_PINS.has(d));
  return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
}
const newMac = () => crypto.randomBytes(6).map((b, i) => (i === 0 ? (b & 0xfe) | 0x02 : b)) // lokal, nicht Multicast
  .toString("hex").toUpperCase().match(/../g).join(":");
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(CFGFILE, "utf8")); } catch { /* neu */ }
  require("./src/altkonfig").uebernehmen(cfg); // 0.9.34: Einstellungen aus älteren Fassungen übernehmen
cfg = {
  pin: newPin(), username: newMac(), advertiser: "ciao", box: "", // 0.9.0: Box-Adresse wird vom TV-Plugin übernommen
  homeSwitches: [], // 0.9.19 (Issue 4): kein automatischer „Home 1“ mehr – erschien in Apple Home ohne Funktion
  apiKey: "", actions: {}, links: {}, momentary: {}, webCode: "", webSecret: crypto.randomBytes(16).toString("hex"),
  updateUrl: "https://github.com/moehrli-ch/uc-intg-home-bridge", // 0.9.0: Updates über GitHub-Releases
  lang: "auto", remoteLang: "", tvEntity: "", adDelay: 2, expose: [], // 0.3.0
  stromsparen: "normal", // 0.9.7: "normal" | "aus" – "stark" (bei dunkel trennen) gibt es hier nicht: Apple Home muss erreichbar bleiben
  // TV an? null = noch unbekannt (wird beim API-Schlüssel erkannt); bestehende Installationen (vor 0.3.0) hatten es
  tvOn: Object.keys(cfg).length ? true : null,
  ...cfg,
};
if (cfg.tvExpose) { cfg.expose = cfg.tvExpose; delete cfg.tvExpose; } // Name während der Entwicklung von 0.3.0
// 0.2.4: Home-Schalter als {n, name} (feste Nummer); bis 0.2.3 nur Namen, Nummer = Position
cfg.homeSwitches = cfg.homeSwitches.map((x, i) => (typeof x === "string" ? { n: i + 1, name: x } : x));
if (cfg.lang !== "auto" && !i18n.LANGS.includes(cfg.lang)) cfg.lang = "auto";
const saveCfg = () => { try { fs.writeFileSync(CFGFILE, JSON.stringify(cfg, null, 2)); } catch (e) { log("Speichern fehlgeschlagen:", e.message); } };
saveCfg();
// 0.9.3: Sprache automatisch wie die Remote (/api/cfg/localization), sonst Englisch – ausser selbst gewählt
const L = cfg.lang !== "auto" ? cfg.lang : i18n.LANGS.includes(cfg.remoteLang) ? cfg.remoteLang : "en";
const N = (key) => i18n.t(i18n.NAMES, key, L); // Name in Apple Home (Sprache beim Start)

// ---------- HomeKit-Bridge ----------
hap.HAPStorage.setCustomStoragePath(path.join(DIR, "hap"));
const { Service: S, Characteristic: C } = hap;
// 0.9.19 (Issue 4): Name nach Modell – auf der Remote Two hiess die Bridge sonst „… for Remote 3“. Das Modell wird beim Start
// gelesen (/api/pub/version, ohne Schlüssel) und gemerkt; ein neues Modell gilt ab dem nächsten Start.
const MODEL_NAMES = { UCR2: "Remote Two", UCR3: "Remote 3" };
// 0.9.25: Die Integration heisst seit 0.9.24 allgemein „Home Bridge“ → keine Umbenennung auf der Remote Two mehr (Test-Labor: 404 während der Erst-Einrichtung)
// 0.9.24 (Issue 4): Bei einer neuen Installation ist das Modell beim Start noch unbekannt → Name passte erst nach einem Neustart
// („Remote 3“ auf der Remote Two). Jetzt: allgemeiner Name, bis das Modell bekannt ist; publish() wartet bis zu 3 s darauf.
const nameForModel = (m) => (MODEL_NAMES[m] ? `Home Bridge for ${MODEL_NAMES[m]}` : "Home Bridge");
let BRIDGE_NAME = nameForModel(cfg.remoteModel);
const modelKnown = remote.remoteInfo("").then((r) => {
  const m = String(r.model || "").toUpperCase();
  if (MODEL_NAMES[m] && m !== cfg.remoteModel) { cfg.remoteModel = m; saveCfg(); log(`Modell der Remote: ${MODEL_NAMES[m]}`); }
  if (!bridge._server && nameForModel(cfg.remoteModel) !== BRIDGE_NAME) { // noch nicht im Netz angekündigt → Namen anpassen
    usedNames.delete(BRIDGE_NAME.toLowerCase()); BRIDGE_NAME = nameForModel(cfg.remoteModel); usedNames.add(BRIDGE_NAME.toLowerCase());
    bridge.displayName = BRIDGE_NAME; bridge.getService(S.AccessoryInformation).setCharacteristic(C.Name, BRIDGE_NAME);
  }
}).catch(() => { /* egal */ });
const bridge = new hap.Bridge(BRIDGE_NAME, hap.uuid.generate("moehrli.applehome.test.bridge"));
bridge.getService(S.AccessoryInformation)
  .setCharacteristic(C.Manufacturer, "MOEHRLI").setCharacteristic(C.Model, "Home Bridge for Remote 3")
  .setCharacteristic(C.SerialNumber, cfg.username).setCharacteristic(C.FirmwareRevision, info.version);

// Kennung (UUID) kommt nur vom key → Automationen bleiben, auch wenn sich Name oder Sprache ändern
function accessory(name, key) {
  const a = new hap.Accessory(name, hap.uuid.generate("moehrli.applehome.test." + key));
  a.getService(S.AccessoryInformation).setCharacteristic(C.Manufacturer, "MOEHRLI").setCharacteristic(C.Model, "Home Bridge for Remote 3");
  bridge.addBridgedAccessory(a);
  return a;
}
// 0.9.4: Apple Home will Namen ohne Emojis/Sonderzeichen am Anfang/Ende, höchstens 64 Zeichen (Test-Labor 04.10.)
function hkName(s) {
  return String(s || "").replace(/[^\p{L}\p{N} '\-.,&+]/gu, " ").replace(/\s+/g, " ")
    .slice(0, 58).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""); // 58: Platz für Zusatz „ 2“; erst kürzen, dann Enden putzen
}
// doppelte Namen verwirren Siri → Nummer anhängen
const usedNames = new Set([BRIDGE_NAME.toLowerCase()]);
function uniqueName(wanted, suffix) {
  wanted = hkName(wanted) || hkName(suffix) || "Home";
  let name = wanted;
  // 0.3.5: ohne Zusatz „2“, „3“ … (vorher leerer Zusatz → „TV “ mit unsichtbarem Leerzeichen, für Siri gleich)
  if (usedNames.has(name.toLowerCase())) {
    let k = 2; name = `${wanted} ${suffix || k}`;
    while (usedNames.has(name.toLowerCase())) name = `${wanted} ${suffix || ""} ${++k}`.replace(/\s+/g, " ");
    log(`Name „${wanted}“ schon vergeben → „${name}“`); }
  usedNames.add(name.toLowerCase());
  return name;
}
const state = { home: {}, paused: false, ad: false, lastHome: null, homeGets: 0, homeSets: 0 };
// 1.3: nur echte Befehle zählen und halten 60 s „wach“ – eine HomeKit-Verbindung allein nicht (die Zentrale verbindet sich oft neu)
const homeTouch = (what, cmd = true) => { state.lastHome = new Date().toISOString(); log("Apple Home:", what); if (cmd) { strom?.zaehle("homekit_befehle"); strom?.befehl?.(); } };
// 0.9.7: Stromsparen – wird unten nach der Integrations-API angelegt; Takte fragen awake()
let strom = null;
const awake = () => !strom || strom.aktiv;
const hhmmss = () => new Date().toLocaleTimeString("de-CH", { timeZone: "Europe/Zurich" });

// feste TV-Geräte zuerst (ihre Namen haben Vorrang vor Home-Schaltern) – nur wenn TV verwendet wird
const BT = cfg.tvOn === true;
const noop = { updateCharacteristic() {}, getCharacteristic() { return { onGet() { return this; }, onSet() { return this; }, setProps() { return this; } }; } };
// „TV“: Ein = Play, Aus = Pause (0.1.2; 0.1.1 hiess „TV Pause“ mit Ein = Pause – für den User verkehrt)
const play = BT ? accessory(uniqueName(N("play"), ""), "play").addService(S.Switch, N("play")) : noop;
play.getCharacteristic(C.On).onGet(() => !state.paused).onSet(async (v) => {
  state.homeSets++;
  state.paused = !v;
  homeTouch(`TV → ${v ? "Play" : "Pause"}`);
  lastFromHome = `${v ? "Play" : "Pause"} ${hhmmss()}`;
  pushInfo();
  boxKey(v ? KEY.PLAY : KEY.PAUSE); // nicht abwarten: Apple Home bekommt sofort „ok“
});
let lastFromHome = "–";

// 0.3.0: Ereignis-Tasten (nur Einfachdruck) und Sensoren aus TV
function eventButton(nameKey, key) {
  if (!BT) return noop;
  const name = uniqueName(N(nameKey), "");
  const sv = accessory(name, key).addService(S.StatelessProgrammableSwitch, name);
  sv.getCharacteristic(C.ProgrammableSwitchEvent).setProps({ validValues: [C.ProgrammableSwitchEvent.SINGLE_PRESS] });
  return sv;
}
const EV = {
  adStart: eventButton("adStart", "adstart"), // Kennung seit 0.1.0
  adEnd: eventButton("adEnd", "adend"),
  forced: eventButton("forced", "forced"),
  pauseEvt: eventButton("pauseEvt", "pauseevt"),
  playEvt: eventButton("playEvt", "playevt"),
};
const adSensor = BT ? accessory(uniqueName(N("adSensor"), ""), "adrunning").addService(S.OccupancySensor, N("adSensor")) : noop;
adSensor.getCharacteristic(C.OccupancyDetected).onGet(() => (state.ad ? 1 : 0));
// 0.3.7: Sensor „Spielfilm läuft“ – Sendungsart von TV ab 0.5.3 (http://127.0.0.1:9556/now: film true/false; Beta-Port 9558 seit 04.10. weg)
const filmSensor = BT ? accessory(uniqueName(N("filmSensor"), "2"), "filmsensor").addService(S.OccupancySensor, N("filmSensor")) : noop;
filmSensor.getCharacteristic(C.OccupancyDetected).onGet(() => (bt.film ? 1 : 0));
const pausedSensor = BT ? accessory(uniqueName(N("pausedSensor"), "2"), "pausedsensor").addService(S.OccupancySensor, N("pausedSensor")) : noop;
pausedSensor.getCharacteristic(C.OccupancyDetected).onGet(() => (bt.stable === "paused" ? 1 : 0));

const lastEvents = []; // für den Konfigurator
function fire(evKey, why) {
  EV[evKey].updateCharacteristic(C.ProgrammableSwitchEvent, C.ProgrammableSwitchEvent.SINGLE_PRESS);
  lastEvents.unshift(`${hhmmss()} ${i18n.t(i18n.NAMES, evKey, L)}`);
  lastEvents.length = Math.min(lastEvents.length, 8);
  log(`TV → Apple Home: ${i18n.t(i18n.NAMES, evKey, "de")} (${why})`);
}
function setAdSensor(on) { state.ad = on; adSensor.updateCharacteristic(C.OccupancyDetected, on ? 1 : 0); }

// ---------- Home-Schalter ----------
// Nr. n behält immer dieselbe Kennung (home<n> / applehome_home<n>) → Automationen und Remote-Tasten bleiben
const homeSw = {};
cfg.homeSwitches.forEach(({ n, name: wanted }) => {
  const name = uniqueName(wanted || `Home ${n}`, n);
  state.home[n] = false;
  const sv = accessory(name, "home" + n).addService(S.Switch, name);
  sv.getCharacteristic(C.On)
    .onGet(() => { state.homeGets++; return state.home[n]; })
    .onSet((v) => { state.homeSets++; homeTouch(`${name} → ${v ? "an" : "aus"}`); setHome(n, !!v, "Apple Home"); });
  homeSw[n] = { name, sv };
});

// 0.9.17 (Issue 3): Aktivitäten melden beim Starten/Beenden einen Zwischenzustand (z. B. RUNNING). Der galt bisher als „aus“
// → der Schalter in Apple Home sprang kurz auf aus und wieder an. Jetzt zählen nur ON/OFF; dazwischen gilt das Ziel des letzten
// Befehls aus Apple Home (max. 2 min), sonst der letzte feste Zustand.
const finalState = {}, wanted = {};
function onOff(id, st) {
  if (st === "ON" || st === "OFF") { finalState[id] = st === "ON"; delete wanted[id]; return finalState[id]; }
  if (wanted[id] && wanted[id].until > Date.now()) return wanted[id].on;
  return null; // Zwischenzustand ohne eigenen Befehl → nichts ändern
}
const shownOn = (id) => { const v = onOff(id, live.get(id)?.state); return v === null ? !!finalState[id] : v; };

// ---------- 0.3.0: Funktionen der Remote (Schalter/Aktivitäten mit Zustand; Knöpfe, Makros, Guide als Taster) ----------
const STATEFUL = new Set(["switch", "activity"]);
const CMD = { switch: ["switch.on", "switch.off"], activity: ["activity.on", "activity.off"], button: ["button.push"], macro: ["macro.run"] };
const btFn = {}; // id → { f, sv }
// 0.9.4: Apple Home nimmt höchstens 150 Geräte pro Bridge (Bridge selbst + 149) – was darüber geht, wird ausgelassen
const MAX_ACC = 149;
const fnKind = (f) => N({ activity: "kindActivity", macro: "kindMacro" }[f.kind] || "kindFunction");
state.skipped = 0;
for (const f of cfg.expose) {
  if (bridge.bridgedAccessories.length >= MAX_ACC) { state.skipped++; continue; }
  const base = remote.nameOf(f.name, L) || fnKind(f); // ohne Namen: „Aktivität“, „Aktivität 2“ …
  // TV-Funktionen bekommen „TV“ vorne, damit Siri sie von anderen unterscheidet
  const name = uniqueName(f.intg?.startsWith("tvdienst_demo") && !/^TV/i.test(base) ? `TV ${base}` : base, fnKind(f));
  const stateful = STATEFUL.has(f.kind);
  const sv = accessory(name, "fn:" + f.id).addService(S.Switch, name);
  sv.getCharacteristic(C.On)
    .onGet(() => (stateful ? shownOn(f.entity) : false))
    .onSet(async (v) => {
      state.homeSets++;
      if (!stateful && !v) return;
      homeTouch(`${name} → ${stateful ? (v ? "an" : "aus") : "gedrückt"}`);
      if (stateful) wanted[f.entity] = { on: !!v, until: Date.now() + 120000 };
      const cmd = f.kind === "cmd" ? f.cmd : stateful ? CMD[f.kind][v ? 0 : 1] : CMD[f.kind]?.[0];
      if (cmd) await remoteCmd(f.entity, cmd, name);
      if (!stateful) setTimeout(() => sv.updateCharacteristic(C.On, false), 1000); // Taster
    });
  btFn[f.id] = { f, sv };
}
if (state.skipped) log(`Apple Home erlaubt höchstens ${MAX_ACC} Geräte pro Bridge – ${state.skipped} Funktion(en) ausgelassen. Im Konfigurator weniger auswählen.`);
async function remoteCmd(entity, cmd, why) {
  strom?.zaehle("remote_befehle");
  if (!cfg.apiKey) { log(`${why}: kein API-Schlüssel – Konfigurator → Einstellungen → Remote-PIN`); return false; }
  const t = Date.now();
  try { await remote.command(cfg.apiKey, entity, cmd); log(`Remote: ${cmd} ${entity} (${why}, ${Date.now() - t} ms)`); return true; }
  catch (e) {
    // 0.9.17: Aktivität läuft gerade an/ab (z. B. Schalter „folgt Aktivität“ + eigene Aktion schicken denselben Befehl) – kein Fehler
    if (/Remote-API 409/.test(e.message) && /already running/i.test(e.message)) { log(`Remote: ${cmd} ${entity} – Aktivität läuft gerade, Befehl übersprungen`); return true; }
    log(`Remote: ${cmd} ${entity} fehlgeschlagen: ${e.message}`); return false;
  }
}

// ---------- Box (0.1.1): eigene ADB-Verbindung wie TV, gleicher Schlüssel → keine Rückfrage am TV ----------
const { AdbConnection } = require("./src/adb");
const KEY = { PLAY: 126, PAUSE: 127 };
// 0.2.3: Box-Tasten für Home-Schalter-Aktionen (Android-Tastencodes)
const BOX_KEYS = { 126: "Play", 127: "Pause", 85: "Play/Pause", 86: "Stop", 90: "⏩", 89: "⏪",
  166: "CH +", 167: "CH −", 3: "Home", 4: "Back", 23: "OK", 172: "Guide", 165: "Info",
  24: "Vol +", 25: "Vol −", 164: "Mute", 26: "Power" };
let adb = null;
// 0.9.0: Box-Adresse vom TV-Plugin (Port 9556; Beta 9558 gibt es seit 04.10. nicht mehr) – dann muss niemand eine IP eintragen
async function boxHost() {
  if (cfg.box) return cfg.box;
  for (const port of [TVBOX_PORT]) {
    try {
      const j = await new Promise((ok, no) => require("http").get(`http://127.0.0.1:${port}/info`, { timeout: 2000 }, (r) => {
        let t = ""; r.on("data", (c) => (t += c)); r.on("end", () => { try { ok(JSON.parse(t)); } catch (e) { no(e); } });
      }).on("error", no).on("timeout", function () { this.destroy(new Error("timeout")); }));
      if (j?.cfg?.host) { cfg.box = j.cfg.host; saveCfg(); log(`Box-Adresse vom TV-Plugin übernommen (Port ${port})`); return cfg.box; }
    } catch { /* nächster */ }
  }
  return "";
}
// 0.9.9: Taste über TV-Box-Integration (ab 0.5.55: POST 127.0.0.1:9556/taste) – deren ADB-Verbindung, kein eigener Schlüssel,
// keine „USB-Debugging zulassen?“-Frage am TV. Ergebnis: "ok" | "fallback" (TV-Box-Integration fehlt/zu alt) | "error"
function tvboxKey(code) {
  return new Promise((ok) => {
    const body = JSON.stringify({ code });
    const req = require("http").request({ host: "127.0.0.1", port: TVBOX_PORT, path: "/taste", method: "POST", timeout: 3000,
      headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } }, (res) => {
      let t = ""; res.on("data", (c) => (t += c));
      res.on("end", () => {
        let j = {}; try { j = JSON.parse(t); } catch { /* egal */ }
        if (res.statusCode === 200 && j.ok) ok({ r: "ok", ms: j.ms });
        else if (res.statusCode === 404) ok({ r: "fallback" }); // TV-Box-Integration vor 0.5.55 kennt /taste nicht
        // 0.9.11: „Taste nicht erlaubt“ nur melden – ein Rückfall würde die eigene Verbindung aufbauen (Frage am TV, Test-Labor 06.10.)
        else if (res.statusCode === 400 && /nicht erlaubt/.test(j.error || "")) ok({ r: "error", why: "diese Taste lässt TV-Box-Integration nicht zu" });
        else ok({ r: "error", why: `${res.statusCode} ${j.error || ""}`.trim() });
      });
    });
    req.on("timeout", () => { req.destroy(); ok({ r: "error", why: "keine Antwort in 3 s" }); });
    // 0.9.11: abgelehnt = TV-Box-Integration startet gerade neu (Update/Absturz). Box-Tasten gibt es nur mit TV, das Plugin ist also
    // installiert → KEIN Rückfall auf die eigene Verbindung, sonst fragt die Box wieder „USB-Debugging zulassen?“ (Test-Labor 06.10.)
    req.on("error", (e) => ok({ r: "error", why: e.code === "ECONNREFUSED" ? "TV-Box-Integration antwortet nicht (startet gerade neu?) – bitte gleich nochmals schalten" : e.message }));
    req.end(body);
  });
}
async function boxKey(code) {
  const t = Date.now();
  const via = await tvboxKey(code);
  if (via.r === "ok") { log(`Box: Taste ${BOX_KEYS[code] || code} über TV-Box-Integration gesendet (${Date.now() - t} ms)`); return; }
  // Box über TV-Box-Integration nicht erreichbar: NICHT selbst verbinden – sonst fragt die Box nach dem eigenen Schlüssel
  if (via.r === "error") { log(`Box: Taste ${BOX_KEYS[code] || code} nicht gesendet – TV-Box-Integration meldet: ${via.why}`); return; }
  if (!(await boxHost())) { log("Box-Taste: keine Box-Adresse (Konfigurator → Einstellungen)"); return; }
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const conn = await adbReady();
      await conn.shell(`input keyevent ${code}`, 5000);
      log(`Box ${cfg.box}: Taste ${BOX_KEYS[code] || code} gesendet (${Date.now() - t} ms)`);
      return;
    } catch (e) {
      log(`Box ${cfg.box}: Versuch ${attempt} fehlgeschlagen: ${e.message}`);
      try { adb?.close(); } catch { /* egal */ }
      adb = null;
      // Box wartet auf „USB-Debugging zulassen?“ – nicht gleich nochmals verbinden, sonst kommt die Frage ein zweites Mal
      if (e.message === "AUTH_TIMEOUT") { log("Box: Bitte am TV „USB-Debugging zulassen“ mit „Immer von diesem Computer zulassen“ bestätigen"); return; }
    }
  }
}
// 0.9.9: nur EINE Verbindung gleichzeitig aufbauen. Vorher baute ein zweiter Tastendruck während des Verbindens eine
// zweite Verbindung auf → die Box fragte zweimal „USB-Debugging zulassen?“ (User 06.10.)
let adbConnecting = null;
function adbReady() {
  if (adb?.connected) return Promise.resolve(adb);
  if (!adbConnecting) {
    const conn = new AdbConnection({ host: cfg.box, keyDir: DIR });
    conn.on("close", () => { if (adb === conn) adb = null; });
    adbConnecting = conn.connect(30000) // Zeit für die Bestätigung am TV
      .then(() => { adb = conn; return conn; })
      .catch((e) => { try { conn.close(); } catch { /* egal */ } throw e; })
      .finally(() => { adbConnecting = null; });
  }
  return adbConnecting;
}

// ---------- Aktionen der Home-Schalter ----------
// "key:<code>" (Box), "macro:<id>", "act_on:<id>", "act_off:<id>" (Remote)
async function runAction(spec, why) {
  if (!spec) return;
  const [type, id] = [spec.slice(0, spec.indexOf(":")), spec.slice(spec.indexOf(":") + 1)];
  if (type === "key") return BT ? boxKey(+id) : log(`Aktion ${spec}: Box-Tasten nur mit TV`);
  const cmd = { macro: "macro.run", act_on: "activity.on", act_off: "activity.off" }[type];
  if (cmd) await remoteCmd(id, cmd, why);
}
function setHome(n, on, from) {
  const h = homeSw[n];
  if (!h) return;
  const changed = state.home[n] !== on;
  state.home[n] = on;
  const a = cfg.actions[n];
  const fromActivity = from === "Aktivität";
  if (changed && a && !fromActivity && from !== "Taster") runAction(on ? a.on : a.off, `${h.name} ${on ? "an" : "aus"}`);
  // 0.2.6: verknüpfte Aktivität mitschalten (nicht, wenn die Änderung von der Aktivität selbst kommt)
  if (changed && cfg.links[n] && !fromActivity && from !== "Taster") {
    linkHold[n] = Date.now() + 30000; // Ein-/Ausschalt-Sequenzen dauern – so lange nicht vom alten Zustand zurückstellen
    runAction(`${on ? "act_on" : "act_off"}:${cfg.links[n]}`, `${h.name} ${on ? "an" : "aus"} → Aktivität`);
  }
  // 0.2.8: Taster → nach 1 s von selbst aus (ohne Aus-Aktion), damit jeder Druck die Szene/Automation neu auslöst
  if (on && changed && cfg.momentary[n]) setTimeout(() => { if (state.home[n]) setHome(n, false, "Taster"); }, 1000);
  h.sv.updateCharacteristic(C.On, on);
  api.updateEntityAttributes("applehome_home" + n, { [uc.SwitchAttributes.State]: on ? uc.SwitchStates.On : uc.SwitchStates.Off });
  if (from !== "Apple Home" && from !== "Taster") log(`${h.name} → ${on ? "an" : "aus"} (von ${from})`);
}

// ---------- 0.3.0: Live-Verbindung zur Remote (TV, TV-Schalter, Aktivitäten) ----------
// 0.9.8: nur die nötigen Kanäle; Player-Meldungen nur, wenn TV (TV-Box-Integration) verwendet wird (Werbung/Pause)
const live = new Live({ getKey: () => cfg.apiKey, log,
  channels: () => ["entity_activity", "entity_switch", ...(cfg.tvOn === true ? ["entity_media_player"] : [])] });
live.on("message", () => strom?.zaehle("live_meldungen")); // 0.9.7: Messung – wie viele Meldungen die Remote schickt
const linkHold = {};
const lastActState = {};
function onActivity(n, id, on) {
  const was = lastActState[id];
  lastActState[id] = on;
  if (was !== undefined && was !== on) linkHold[n] = 0; // echte Änderung der Aktivität gilt sofort
  if ((linkHold[n] || 0) > Date.now()) return;
  if (state.home[n] !== on) { log(`Aktivität ${id} → ${on ? "an" : "aus"} → ${homeSw[n].name} ${on ? "an" : "aus"}`); setHome(+n, on, "Aktivität"); }
}
// nach der Schonzeit nochmals mit dem letzten bekannten Zustand abgleichen
setInterval(() => {
  if (!awake()) return; // Display dunkel: nur Abgleich, die Live-Meldungen kommen trotzdem sofort
  for (const [n, id] of Object.entries(cfg.links)) {
    const a = live.get(id);
    if (!a || !homeSw[n] || (linkHold[n] || 0) > Date.now() || (a.state !== "ON" && a.state !== "OFF")) continue; // Zwischenzustand: warten
    if (state.home[n] !== (a.state === "ON")) onActivity(n, id, a.state === "ON");
  }
}, 10000).unref();

// TV lesen: Zustand (PLAYING/PAUSED) und zweite Zeile („… · Werbung noch 2:13“, „… · Pflicht-Werbung 0:20“)
const bt = { st: "", line: "", stable: "", ad: false, forced: false, adTimer: null, stTimer: null, title: null, film: false, kind: null };
// Sendungsart nur beim Sendungswechsel fragen (Katalog antwortet nach ein paar Sekunden) – kein Dauer-Abfragen (Akku)
let nowTimers = [];
function tvNowPort() { return TVBOX_PORT; } // 0.9.4: nur noch Hauptversion (TV-Box-Integration), Beta 9558 entfernt
function fetchNow() {
  strom?.zaehle("abfragen");
  return new Promise((ok) => {
    require("http").get(`http://${process.env.HB_NOW_HOST || "127.0.0.1"}:${tvNowPort()}/now`, { timeout: 3000 }, (res) => {
      let t = ""; res.on("data", (c) => (t += c)); res.on("end", () => { try { ok(JSON.parse(t)); } catch { ok(null); } });
    }).on("error", () => ok(null)).on("timeout", function () { this.destroy(); ok(null); });
  });
}
function setFilm(on, why) {
  if (bt.film === on) return;
  bt.film = on; filmSensor.updateCharacteristic(C.OccupancyDetected, on ? 1 : 0);
  log(`TV → Apple Home: ${i18n.t(i18n.NAMES, "filmSensor", "de")} ${on ? "an" : "aus"} (${why})`);
}
function checkKind() {
  for (const t of nowTimers) clearTimeout(t);
  nowTimers = [1500, 5000, 12000, 30000].map((ms) => setTimeout(async () => {
    const n = await fetchNow();
    if (!n) return; // TV ohne /now (vor 0.5.3) oder nicht erreichbar
    bt.kind = n.active ? n.kind : null;
    setFilm(!!(n.active && n.film), `${n.title || "–"} · ${n.kind || "?"}`);
    if (n.kind || !n.active) { for (const x of nowTimers) clearTimeout(x); nowTimers = []; }
  }, ms));
}
function evalTv(a) {
  const title = a.media_title || "";
  if (title !== bt.title) { bt.title = title; checkKind(); }
  bt.st = a.state || ""; bt.line = a.media_artist || "";
  const active = bt.st === "PLAYING" || bt.st === "PAUSED";
  const ad = active && /(^|·\s)(Werbung noch|Pflicht-Werbung)\b/.test(bt.line);
  const forced = active && /(^|·\s)Pflicht-Werbung\b/.test(bt.line);
  // Play/Pause erst nach 1 s stabil melden (TV springt beim Umschalten kurz Play → Pause → Play)
  const want = bt.st === "PLAYING" ? "playing" : bt.st === "PAUSED" ? "paused" : "off";
  clearTimeout(bt.stTimer);
  bt.stTimer = setTimeout(() => {
    if (want === bt.stable) return;
    const prev = bt.stable;
    bt.stable = want;
    state.paused = want !== "playing";
    play.updateCharacteristic(C.On, want === "playing");
    pausedSensor.updateCharacteristic(C.OccupancyDetected, want === "paused" ? 1 : 0);
    if (prev === "playing" && want === "paused") fire("pauseEvt", "TV pausiert");
    if (prev === "paused" && want === "playing") fire("playEvt", "TV läuft weiter");
  }, 1000);
  // Werbung erst nach adDelay Sekunden melden (ein Auto-Skip-Sprung ist kürzer)
  if (ad && !bt.ad && !bt.adTimer) {
    bt.adTimer = setTimeout(() => {
      bt.adTimer = null;
      if (!bt.pendingAd) return;
      bt.ad = true; setAdSensor(true);
      fire("adStart", bt.line);
      if (bt.pendingForced) { bt.forced = true; fire("forced", bt.line); }
    }, Math.max(0, +cfg.adDelay || 0) * 1000);
  }
  bt.pendingAd = ad; bt.pendingForced = forced;
  if (ad && bt.ad && forced && !bt.forced) { bt.forced = true; fire("forced", bt.line); }
  if (!ad) {
    if (bt.adTimer) { clearTimeout(bt.adTimer); bt.adTimer = null; }
    if (bt.ad) { bt.ad = false; bt.forced = false; setAdSensor(false); fire("adEnd", bt.line || bt.st); }
  }
}
live.on("change", (id, attrs) => {
  if (BT && id === cfg.tvEntity) evalTv(attrs);
  if (!("state" in attrs)) return;
  const on = onOff(id, attrs.state); // null = Zwischenzustand → Schalter bleiben, wie sie sind
  if (on === null) return;
  for (const x of Object.values(btFn)) if (x.f.entity === id && STATEFUL.has(x.f.kind)) x.sv.updateCharacteristic(C.On, on);
  for (const [n, aid] of Object.entries(cfg.links)) if (aid === id && homeSw[n]) onActivity(n, id, on);
});
// 0.9.3: Sprache der Remote lesen; ändert sie sich und ist „automatisch“ eingestellt → Neustart (Namen in Apple Home)
async function syncRemoteLang() {
  if (!cfg.apiKey) return false;
  try {
    const code = String((await remote.localization(cfg.apiKey))?.language_code || "").slice(0, 2).toLowerCase();
    if (!i18n.LANGS.includes(code) || code === cfg.remoteLang) return false;
    cfg.remoteLang = code; saveCfg();
    log(`Sprache der Remote: ${code}`);
    if (cfg.lang === "auto" && code !== L) { log("Sprache automatisch → Neustart"); setTimeout(restart, 1500); return true; }
  } catch (e) { log("Sprache der Remote nicht lesbar:", e.message); }
  return false;
}
function startLive() {
  syncRemoteLang();
  if (!cfg.apiKey) return;
  live.watchIds([...(BT ? [cfg.tvEntity] : []), ...cfg.expose.filter((f) => STATEFUL.has(f.kind)).map((f) => f.entity), ...Object.values(cfg.links)]).catch(() => {});
  live.start();
}

// ---------- Kopplung, Start der Bridge ----------
let paired = false;
bridge.on("paired", () => { paired = true; log("GEKOPPELT mit Apple Home ✅"); pushInfo(); });
bridge.on("unpaired", () => { paired = false; log("Kopplung von Apple Home entfernt"); pushInfo(); });
bridge.on("advertised", () => log(`Bridge im Netz angekündigt (${cfg.advertiser})`));
bridge.on("identify", (p, cb) => { log("Apple Home: Identifizieren", p ? "(gekoppelt)" : "(beim Hinzufügen)"); cb(); });

let conns = 0;
async function publish() {
  await Promise.race([modelKnown, new Promise((ok) => setTimeout(ok, 3000))]); // Name nach Modell (0.9.24)
  bridge.publish({ username: cfg.username, pincode: cfg.pin, port: HAP_PORT, category: hap.Categories.BRIDGE, advertiser: cfg.advertiser })
    .then(() => {
      paired = bridge._accessoryInfo?.paired?.() ?? false;
      const http = bridge._server?.httpServer;
      http?.on?.("connection-opened", (c) => { conns++; homeTouch(`Verbindung von ${c.remoteAddress} (offen: ${conns})`, false); });
      http?.on?.("connection-closed", (c) => { conns = Math.max(0, conns - 1); log(`Apple Home: Verbindung zu ${c.remoteAddress} zu (offen: ${conns})`); });
      log(`HomeKit-Bridge „${BRIDGE_NAME}“ läuft · ${Object.keys(bridge.bridgedAccessories).length} Geräte · Kopplungscode ${pinShown()} · ${paired ? "bereits gekoppelt" : "noch nicht gekoppelt"} · Setup-Link ${bridge.setupURI()}`);
      pushInfo();
    }).catch((e) => log("Bridge-Start fehlgeschlagen:", e?.stack || e));
}

// ---------- Remote: Entities (Namen in allen Sprachen der Remote) ----------
const api = new uc.IntegrationAPI();
const ID = { adstart: "applehome_adstart", info: "applehome_info" };
for (const [n, h] of Object.entries(homeSw)) {
  const nm = Object.fromEntries(i18n.LANGS.map((l) => [l, h.name]));
  api.addAvailableEntity(new uc.Switch("applehome_home" + n, nm, {
    features: [uc.SwitchFeatures.OnOff, uc.SwitchFeatures.Toggle],
    attributes: { [uc.SwitchAttributes.State]: uc.SwitchStates.Off },
    cmdHandler: async (entity, cmd) => {
      setHome(n, cmd === uc.SwitchCommands.On ? true : cmd === uc.SwitchCommands.Off ? false : !state.home[n], "Remote-Knopf");
      return uc.StatusCodes.Ok;
    },
  }));
}
if (BT) api.addAvailableEntity(new uc.Button(ID.adstart, i18n.all(i18n.NAMES, "testAd"), {
  icon: "uc:bell", state: uc.ButtonStates.Available,
  cmdHandler: async () => { testAd("Remote-Knopf"); return uc.StatusCodes.Ok; },
}));
api.addAvailableEntity(new uc.Sensor(ID.info, i18n.all(i18n.NAMES, "info"), {
  attributes: { [uc.SensorAttributes.State]: uc.SensorStates.On, [uc.SensorAttributes.Value]: pinShown() },
  deviceClass: uc.SensorDeviceClasses.Custom,
}));
// Test von Hand: Werbung beginnt → 30 s → Werbung vorbei
let testTimer = null;
function testAd(from) {
  fire("adStart", `Test von ${from}`); setAdSensor(true);
  clearTimeout(testTimer);
  testTimer = setTimeout(() => { if (!bt.ad) { setAdSensor(false); fire("adEnd", "Test vorbei"); } }, 30000);
}
let infoText = "";
// 0.9.5: force = immer senden – der Sensor wird erst nach dem Verbinden abonniert, sonst bliebe er leer (Test-Labor 04.10.)
function pushInfo(force = false) {
  const st = (k) => i18n.t(i18n.SETUP, k, L);
  // 0.9.24 (Issue 4): fehlende PIN sichtbar; „Home: –“ (letzter TV-Befehl aus Apple Home) nur, wenn es einen gab
  const t = `${st("code")} ${pinShown()} · ${paired ? st("paired") : st("notPaired")} · ${cfg.apiKey ? st("keyOk") : "⚠️ " + st("keyMissing")}${lastFromHome !== "–" ? ` · ${st("lastHome")}: ${lastFromHome}` : ""}`;
  if (t === infoText && !force) return;
  infoText = t;
  api.updateEntityAttributes(ID.info, { [uc.SensorAttributes.State]: uc.SensorStates.On, [uc.SensorAttributes.Value]: t });
}

// ---------- Einrichtung auf der Remote (schlank – alles Weitere im Konfigurator) ----------
// 0.9.16: Kopplungscode überall im Format der Home-App (1234-5678); hap-nodejs braucht intern 123-45-678
// QR-Code der Kopplung als Bild (GIF, ca. 230 px) für die Einrichtung auf der Remote
function qrDataUrl(klein) {
  const qr = require("qrcode-generator")(0, "M");
  qr.addData(bridge.setupURI()); qr.make();
  // 0.9.26/0.9.27 (Issue 4): kleiner (165 px auf Seite 1, 132 px im Schritt „Koppeln“, vorher 264 px). Der Web-Konfigurator zentriert die Seite senkrecht; ist sie
  // höher als das Fenster, fehlt der obere Teil und lässt sich auch nicht heranscrollen. Darum bleibt Seite 1 kurz.
  // Gemessen: bei 538 px Fensterhöhe bleiben nur ~314 px Platz – ein 198-px-Bild passt mit seiner Überschrift hinein.
  // klein = zweite Anzeige im Schritt „Koppeln“ (132 px): dort steht noch das Häkchen „Später koppeln“ darunter,
  // und nur eine kurze Seite kommt bei kleinen Fenstern heil durch. Das grosse Bild steht auf der ersten Seite.
  const cell = klein ? 4 : Math.max(4, Math.round(125 / qr.getModuleCount()));
  return qr.createDataURL(cell, cell * 4); // 0.9.21: weisse Ruhezone 4 Module (Rand in Pixeln), sonst auf dunklem Konfigurator nicht scanbar
}
function pinShown() { return cfg.pin.replace(/\D/g, "").replace(/^(\d{4})(\d{4})$/, "$1-$2"); } // Funktion (nicht const): wird schon weiter oben gebraucht
// 0.9.16: Update-Stand einmal holen, Text dann je Sprache (Einrichtung zeigte „Installed: …“ nur in einer Sprache)
async function updateState() {
  if (!cfg.updateUrl) return {};
  try {
    const src = await Promise.race([updater.resolveSource(cfg.updateUrl), new Promise((_, rej) => setTimeout(() => rej(new Error("keine Antwort")), 3000))]);
    return { version: src.version };
  } catch (e) { return { error: e.message }; }
}
function updateText(u, lang) {
  const st = (k, v) => i18n.t(i18n.SETUP, k, lang, v);
  const inst = st("installed", { v: info.version });
  if (u.error) return `${inst} · ${u.error}`;
  if (!u.version) return inst;
  return updater.newer(u.version, info.version) ? `${inst} · ${st("available", { v: u.version })}` : `${inst} · ${st("current")}`;
}
async function updateInfo(lang = L) {
  const st = (k, v) => i18n.t(i18n.SETUP, k, lang, v);
  const inst = st("installed", { v: info.version });
  if (!cfg.updateUrl) return { text: inst, newer: false };
  try {
    const src = await Promise.race([updater.resolveSource(cfg.updateUrl), new Promise((_, rej) => setTimeout(() => rej(new Error("keine Antwort")), 3000))]);
    return updater.newer(src.version, info.version)
      ? { text: `${inst} · ${st("available", { v: src.version })}`, newer: true, available: src.version }
      : { text: `${inst} · ${st("current")}`, newer: false };
  } catch (e) { return { text: `${inst} · ${e.message}`, newer: false }; }
}
function webUrl() {
  const ip = Object.values(require("os").networkInterfaces()).flat().find((x) => x && x.family === "IPv4" && !x.internal)?.address || "<Remote>";
  return `http://${ip}:${WEB_PORT}/`;
}
// 0.9.24 (Issue 4): Einrichtung in Schritten. Schritt 1 zeigt oben das Nötige (QR-Code, Bridge-Name, PIN, Einstellungsseite),
// darunter die Sonderfälle. Danach wird geprüft statt still abgeschlossen: PIN fehlt → Schritt „PIN“, nicht gekoppelt →
// Schritt „Koppeln“ (wiederholt sich, bis die Home-App gekoppelt hat oder „Später koppeln“ gewählt ist).
const setupFlow = { skipPin: false, startedOver: false };
const SA = (k, v) => i18n.all(i18n.SETUP, k, v);
const SPER = (fn) => Object.fromEntries(i18n.LANGS.map((l) => [l, fn((k, v) => i18n.t(i18n.SETUP, k, l, v))]));
// 0.9.27: Der Kopplungscode steht **unter** dem Bild im selben Feld. Grund: Bei kleinen Fenstern schneidet der
// Konfigurator oben ab – die Überschrift kann also fehlen, alles darunter bleibt sichtbar. (0.9.26 stand er oben.)
// zusatz: "hinweis" = Kurzanleitung darunter (Schritt „Koppeln“), "nochnicht" = Hinweis, dass es noch nicht geklappt hat
const qrField = (zusatz, klein) => {
  const bild = qrDataUrl(klein);
  const extra = (s) => (zusatz === "hinweis" ? `\n\n${s("pairShort")}` : zusatz === "nochnicht" ? `\n\n${s("stillNotPaired")}` : "");
  // Im Schritt „Koppeln“ steht der Name der Bridge in der Überschrift – dort sucht man ihn in der Home-App, und
  // als Überschrift kostet er keine Höhe (bei sehr kleinen Fenstern fällt höchstens er weg, nie Bild oder Code).
  const titel = zusatz ? SPER((s) => `${s("qrLabel")} · ${BRIDGE_NAME}`) : SA("qrLabel");
  return { id: "qr", label: titel, field: { label: { value: SPER((s) => `![QR](${bild})\n\n**${pinShown()}** · ${paired ? s("paired") : s("notPaired")}${extra(s)}`) } } };
};
const pinLabel = () => SPER((s) => `${s("pin")} · ${cfg.apiKey ? s("keyOk") : s("keyMissing")}`);
function askStep(title, fields) { setupBusyUntil = Date.now() + 10 * 60000; return new uc.RequestUserInput(title, fields); } // solange ein Schritt offen ist: kein Neustart
function stepPin() {
  return askStep(SA("needPin"), [
    { id: "pinInfo", label: SA("needPin"), field: { label: { value: SA("needPinText") } } },
    { id: "pin2", label: pinLabel(), field: { text: { value: "" } } },
    { id: "skipPin", label: SA("skipPin"), field: { checkbox: { value: false } } },
  ]);
}
function stepPair(again) {
  return askStep(SA("needPair"), [
    // 0.9.27: nur noch zwei Felder. Kopplungscode und Kurzanleitung stehen **im** QR-Feld unter dem Bild – gemessen:
    // sonst ist die Seite 607 px hoch, der Konfigurator hat bei 538 px Fenster nur 314 px Platz und schneidet das Bild an.
    qrField(again ? "nochnicht" : "hinweis", true),
    { id: "skipPair", label: SA("skipPair"), field: { checkbox: { value: false } } },
  ]);
}
// 0.9.26 (Issue 4): Seite 2 – alles, was selten gebraucht wird. So bleibt Seite 1 kurz genug, dass nichts abgeschnitten wird.
function stepMore() {
  const u = setupFlow.u || {};
  // Überschrift trägt den Versionsstand mit – spart eine eigene Zeile, damit auch diese Seite ins Fenster passt.
  // Name der Bridge und die Kopplungs-Anleitung stehen im Schritt „Koppeln“, darum hier nicht noch einmal.
  return askStep(SA("more"), [
    // 0.9.27: Versionsstand im Text (nicht in der Überschrift) – bei kleinen Fenstern fehlt oben höchstens dieser Hinweis
    { id: "moreInfo", label: SA("more"), field: { label: { value: Object.fromEntries(i18n.LANGS.map((l) => [l, `${i18n.t(i18n.SETUP, "moreText", l)} · ${updateText(u, l)}`])) } } },
    { id: "pinMore", label: pinLabel(), field: { text: { value: "" } } },
    { id: "web", label: SA("web"), field: { label: { value: SA("openBrowser", { url: webUrl() }) } } },
  ]);
}
// 0.9.27: zweite Hälfte der weiteren Einstellungen. Zwei kurze Seiten statt einer langen – sonst schneidet der
// Konfigurator bei kleinen Fenstern oben ab (gemessen: fünf Felder = 600 px Inhalt bei 314 px Platz).
function stepMore2() {
  return askStep(SA("more"), [
    { id: "webCode", label: SPER((s) => `${s("webCode")} (${cfg.webCode ? s("webCodeSet") : s("webCodeNone")})`), field: { text: { value: "" } } },
    { id: "stromsparen", label: SA("power"), field: { dropdown: { value: cfg.stromsparen === "aus" ? "aus" : "normal",
      items: [{ id: "normal", label: SA("powerOn") }, { id: "aus", label: SA("powerOff") }] } } },
  ]);
}
function nextStep() {
  if (!cfg.apiKey && !setupFlow.skipPin) return stepPin();
  if (!paired && !setupFlow.startedOver) return stepPair(false); // nach „Neu beginnen“ erst nach dem Neustart koppeln (neuer Code)
  setupBusyUntil = Date.now() + 60000; // Neustarts erst nach dem Abo der Remote (Issue 2), höchstens 60 s
  return new uc.SetupComplete();
}
const isTrue = (x) => x === true || x === "true";
async function setupHandler(msg) {
  if (msg instanceof uc.DriverSetupRequest) {
    Object.assign(setupFlow, { skipPin: false, startedOver: false });
    const u = await updateState();
    const upd = { newer: !!u.version && updater.newer(u.version, info.version) };
    // 0.9.19 (Issue 4): Wurde die Integration gelöscht und neu hinzugefügt (keine Neu-Konfiguration), sind Kopplung und
    // Einstellungen noch da. 0.9.24: „Neu beginnen“ ist dann vorgewählt (Wunsch Tester), lässt sich aber abwählen.
    const hasData = paired || !!cfg.apiKey || cfg.homeSwitches.length > 0 || cfg.expose.length > 0;
    const fresh = msg.reconfigure === false && hasData;
    // 0.9.26 (Issue 4): Seite 1 bleibt kurz – der Web-Konfigurator zentriert eine zu hohe Seite, dann fehlt oben etwas
    // (beim Tester der QR-Code) und es lässt sich nicht hinscrollen. Alles Seltene steht jetzt auf Seite 2 („Weitere
    // Einstellungen“). Ist ein Update da, hat das auf Seite 1 Vorrang; der QR-Code kommt dann im Schritt „Koppeln“.
    setupFlow.u = u; // Seite 2 zeigt denselben Update-Stand, ohne noch einmal nachzufragen
    const showQr = !paired && !upd.newer;
    const fields = [
      ...(fresh ? [{ id: "startOver", label: SA("startOver"), field: { checkbox: { value: true } } },
        { id: "startOverHome", label: SA("startOver"), field: { label: { value: SA("startOverHome") } } }] : []),
      ...(showQr ? [qrField()] : []),
      // Kopplungscode nur, wo er nicht schon beim QR-Bild steht, nicht bei „Neu beginnen“ (dort zählt nur das) und nicht,
      // wenn gekoppelt **und** ein Update ansteht: dann wäre die Seite zu hoch (0.9.28, Test-Labor). Der Code steht in dem
      // Fall auf der Einstellungsseite; wer noch nicht gekoppelt ist, bekommt ihn weiterhin hier.
      ...(!showQr && !fresh && !(paired && upd.newer) ? [{ id: "code", label: SA("code"), field: { label: { value: SPER((s) => `${pinShown()} · ${paired ? s("paired") : `${s("notPaired")} · ${s("qrLater")}`}`) } } }] : []),
      // Hinweis zum Neu-Koppeln nur, wenn „Neu beginnen“ nicht sowieso angeboten wird (das setzt die Kopplung schon zurück)
      ...(paired && !fresh ? [{ id: "repair", label: SA("repair"), field: { label: { value: SA("repairText") } } }] : []),
      // 0.9.27: Versionszeile und Häkchen zusammengelegt – spart eine Zeile, die Seite bleibt knapp
      ...(upd.newer ? [{ id: "installUpdate", label: Object.fromEntries(i18n.LANGS.map((l) => [l, `${i18n.t(i18n.SETUP, "installNow", l)} (${u.version})`])), field: { checkbox: { value: false } } }] : []),
      { id: "more", label: SA("more"), field: { checkbox: { value: false } } },
    ];
    return askStep(SA("title"), fields);
  }
  if (msg instanceof uc.AbortDriverSetup) { setupBusyUntil = Math.min(setupBusyUntil, Date.now() + 3000); log("Einrichtung abgebrochen"); return; } // offene Schritte blockieren keinen Neustart mehr
  if (!(msg instanceof uc.UserDataResponse)) return new uc.SetupError("OTHER");
  const v = msg.inputValues || {};
  // Schritt „PIN“
  if ("skipPin" in v || "pin2" in v) {
    const pin = String(v.pin2 || "").trim();
    if (pin && (await makeApiKey(pin)) === false) return new uc.SetupError(keyError.pin ? "AUTHORIZATION_ERROR" : "OTHER");
    if (!pin && isTrue(v.skipPin)) { setupFlow.skipPin = true; log("Einrichtung: ohne Verbindung zur Remote weiter"); }
    return nextStep();
  }
  // Schritt „Koppeln“
  if ("skipPair" in v) {
    if (paired) return nextStep();
    if (isTrue(v.skipPair)) { log("Einrichtung: später koppeln"); setupBusyUntil = Date.now() + 60000; return new uc.SetupComplete(); }
    return stepPair(true);
  }
  // Schritt 1
  if (isTrue(v.startOver)) { startOver(); setupFlow.startedOver = true; } // vor der PIN: danach wird neu verbunden
  // 0.9.6: falsche PIN → Fehlermeldung auf der Remote statt „OK“ (Test-Labor 05.10.)
  const pinEin = String(v.pin || v.pinMore || "").trim(); // 0.9.28: „pinMore“ = Feld auf der Seite „Weitere Einstellungen“
  if (pinEin && (await makeApiKey(pinEin)) === false) {
    return new uc.SetupError(keyError.pin ? "AUTHORIZATION_ERROR" : "OTHER");
  }
  if (["normal", "aus"].includes(v.stromsparen) && v.stromsparen !== cfg.stromsparen) {
    cfg.stromsparen = v.stromsparen; saveCfg(); log(`Stromsparen: ${cfg.stromsparen}`); strom?.neuStarten();
  }
  const wc = String(v.webCode || "").trim();
  if (wc === "-") { cfg.webCode = ""; saveCfg(); log("Zugangscode für den Konfigurator entfernt"); }
  else if (wc) { cfg.webCode = hashCode(wc); cfg.webSecret = crypto.randomBytes(16).toString("hex"); saveCfg(); log("Zugangscode für den Konfigurator gesetzt"); }
  if (v.installUpdate === true || v.installUpdate === "true") {
    try {
      const r = await installUpdate();
      log(`Einrichtung: Update ${r.status === "installed" ? r.version + " installiert, Neustart" : "nicht nötig"}`);
    } catch (e) {
      log("Einrichtung: Update fehlgeschlagen:", e.message);
      return new uc.SetupError("OTHER"); // Details im Plugin-Log
    }
  }
  if (isTrue(v.more)) return stepMore(); // 0.9.26: Häkchen „Weitere Einstellungen“ auf Seite 1
  if ("pinMore" in v) return stepMore2(); // eigene Kennung: „pinMore“ gibt es nur auf der ersten Hälfte der weiteren Einstellungen
  return nextStep();
}
// 0.2.6: Zugangscode – nur als Hash gespeichert; Anmeldung = Cookie mit HMAC (gilt bis der Code geändert wird)
function hashCode(code) {
  const salt = crypto.randomBytes(8).toString("hex");
  return salt + ":" + crypto.scryptSync(code, salt, 32).toString("hex");
}
function checkCode(code) {
  if (!cfg.webCode) return true;
  const [salt, h] = cfg.webCode.split(":");
  return crypto.timingSafeEqual(crypto.scryptSync(String(code || ""), salt, 32), Buffer.from(h, "hex"));
}
const authToken = () => crypto.createHmac("sha256", cfg.webSecret).update(cfg.webCode).digest("hex");
function authed(req) {
  if (!cfg.webCode) return true;
  const c = (req.headers.cookie || "").split(/;\s*/).find((x) => x.startsWith("ah="))?.slice(3);
  return !!c && c.length === 64 && crypto.timingSafeEqual(Buffer.from(c), Buffer.from(authToken()));
}
const keyError = { pin: false }; // letzter Fehler beim Verbinden: PIN falsch (true) oder etwas anderes
// 0.9.23 (Test-Labor, wie Spiele 0.9.27): Einrichtung und Bridge-Seite können gleichzeitig verbinden (Doppelklick) → ein
// gemeinsamer Ablauf; ein zweiter Aufruf wartet auf denselben Ausgang statt einen zweiten Schlüssel zu erzeugen.
let keyRun = null;
function makeApiKey(pin) {
  if (!keyRun) keyRun = makeApiKeyOnce(pin).finally(() => { keyRun = null; });
  return keyRun;
}
async function makeApiKeyOnce(pin) {
  keyError.pin = false;
  try {
    cfg.apiKey = await remote.createKey(pin, log); saveCfg(); targetCache.at = 0; fnCache.at = 0;
    log("API-Schlüssel der Remote erzeugt ✅ (PIN nicht gespeichert)"); pushInfo(true);
    startLive();
    strom?.neuStarten(); // Stromsparen: jetzt auch „Display dunkel“ erkennen
    if (cfg.tvOn === null) { // TV erkennen → Zusatz einschalten (Geräte der Bridge ändern sich → Neustart)
      const f = await getFunctions(true);
      cfg.tvOn = !!f.tv; saveCfg();
      log(`TV ${f.tv ? "gefunden → TV-Funktionen eingeschaltet, Neustart" : "nicht installiert → ohne TV"}`);
      if (f.tv) { setTimeout(restart, 3000); return "restart"; } // Webseite zeigt „startet neu“ und wartet
    }
    return true;
  } catch (e) {
    keyError.pin = /Anmeldung fehlgeschlagen.*Remote-API 40[13]/.test(e.message); // createKey(): Login mit der PIN abgelehnt (401/403)
    log("API-Schlüssel konnte nicht erzeugt werden:", e.message); return false;
  }
}
// 0.9.19: Neu beginnen (Einrichtung nach dem Löschen der Integration): Kopplung, Zugang, Schalter, Funktionen und Aktionen
// zurücksetzen. Bleiben: Update-Link, Sprache, Stromsparen. Die Bridge muss danach in der Home-App neu hinzugefügt werden.
function startOver() {
  log("Neu beginnen: Kopplung und Einstellungen zurückgesetzt (gewählt bei der Einrichtung) → Neustart");
  try { fs.rmSync(path.join(DIR, "hap"), { recursive: true, force: true }); } catch { /* egal */ }
  Object.assign(cfg, { pin: newPin(), username: newMac(), apiKey: "", homeSwitches: [], actions: {}, links: {}, momentary: {}, expose: [],
    webCode: "", tvOn: null, box: "" });
  saveCfg();
  setTimeout(restart, 1500); // wartet bis nach der Einrichtung (setupBusyUntil)
}
function resetPairing() {
  log("Kopplung zurückgesetzt (neuer Code/neue Bridge) → Neustart");
  try { fs.rmSync(path.join(DIR, "hap"), { recursive: true, force: true }); } catch { /* egal */ }
  cfg.pin = newPin(); cfg.username = newMac(); saveCfg();
  setTimeout(restart, 1500);
}

// ---------- Selbst-Update (0.2.0, wie TV) ----------
let updating = false;
// 0.9.17 (Issue 2): Während die Remote auf das Ergebnis der Einrichtung wartet, nicht neu starten. Vorher löste das Verbinden
// (Sprache der Remote erkannt / TV gefunden) nach 1,5–3 s einen Neustart aus – mitten in der Einrichtung. Die Remote zeigte
// dann „Json deserialize error“, und die Einrichtung schloss erst nach dem Neustart ab.
let setupBusyUntil = 0, restartWaiting = false;
async function restart() {
  const wait = setupBusyUntil - Date.now();
  if (wait > 0) { // jede Sekunde neu prüfen – das Abonnieren der Entities kann die Wartezeit verkürzen
    if (!restartWaiting) log(`Neustart nach der Einrichtung (spätestens in ${Math.ceil(wait / 1000)} s)`);
    restartWaiting = true; setTimeout(restart, Math.min(wait, 1000) + 50); return;
  }
  live.stop();
  try { await bridge.unpublish(); } catch { /* egal */ }
  process.exit(RESTART_CODE); // Überwachung startet sofort neu (Loader nimmt die neueste Version)
}
async function installUpdate() {
  if (updating) throw new Error("Update läuft bereits");
  updating = true;
  try {
    const r = await updater.update({ link: cfg.updateUrl, configDir: DIR, currentVersion: info.version, log });
    if (r.status === "installed") { if (cfg.rejectedVersion) { cfg.rejectedVersion = ""; saveCfg(); } setTimeout(restart, 5000); } // Remote/Webseite bekommt zuerst „fertig“
    return r;
  } catch (e) {
    log(`Update fehlgeschlagen: ${e.message}`); // 0.9.13: steht so auch in der Diagnose (recent_errors)
    throw e;
  } finally { updating = false; }
}
// Laufende Update-Version nach 2 min als bewährt markieren (sonst Rückfall durch den Loader)
const updVersion = altkonfig.umgebung("HB_UPDATE_VERSION"); // auch den Namen einer älteren Fassung annehmen
if (updVersion) setTimeout(() => updater.markGood(DIR, updVersion), Number(process.env.HB_MARK_GOOD_MS) || 120000).unref();
// 0.9.22: automatische Updates wie Spiele/Web-App: alle 5 min beim Update-Link (GitHub-Releases oder Mac-Update-Server) nachsehen.
// SHA-256 prüft der Updater; nie im Tiefschlaf und nicht während der Einrichtung; der Neustart wartet über restart() ebenfalls.
// Kopplung (persist/) und Einstellungen liegen im Konfig-Ordner und bleiben. Leerer Update-Link = automatische Updates aus.
// 0.9.23 (Test-Labor): GitHub höchstens stündlich (API ohne Anmeldung: 60 Abfragen/h je Heimnetz, mehrere Plugins teilen sie),
// Mac-Update-Server alle 5 min. Eine Version mit falscher Prüfsumme wird gemerkt und erst bei neuem Link wieder versucht.
let autoUpdateMsg = "", autoUpdateAt = 0;
async function autoUpdate(force = false) {
  if (!cfg.updateUrl || updating || strom?.zustand === "schlaf" || setupBusyUntil > Date.now()) return;
  if (!force && /github\.com/i.test(cfg.updateUrl) && Date.now() - autoUpdateAt < 60 * 60000) return;
  autoUpdateAt = Date.now();
  updating = true;
  try {
    const r = await updater.update({ link: cfg.updateUrl, configDir: DIR, currentVersion: info.version, skip: cfg.rejectedVersion || "", log });
    if (r.status === "skipped") return;
    if (r.status === "bad") {
      const m = `Update ${r.version} startete nicht (vom Loader als „kaputt“ markiert) – bleibe bei ${info.version}, bis eine neuere Version kommt`;
      if (m !== autoUpdateMsg) log(m);
      autoUpdateMsg = m; return;
    }
    autoUpdateMsg = "";
    if (r.status === "installed") { log(`Automatisches Update: ${r.version} installiert → Neustart`); setTimeout(restart, 2000); }
  } catch (e) {
    if (e.version && cfg.rejectedVersion !== e.version) { cfg.rejectedVersion = e.version; saveCfg(); } // falsche Prüfsumme → gemerkt, nicht alle 5 min neu laden
    if (e.message !== autoUpdateMsg) log("Update-Prüfung:", e.message); // gleiche Meldung nicht alle 5 min
    autoUpdateMsg = e.message;
  } finally { updating = false; }
}
setTimeout(autoUpdate, Number(process.env.HB_UPDATE_FIRST_MS) || 30000).unref();
setInterval(autoUpdate, 5 * 60000).unref();

api.on(uc.Events.Connect, async () => { await api.setDeviceState(uc.DeviceStates.Connected); pushInfo(true); });
api.on(uc.Events.SubscribeEntities, (ids) => {
  log(`Remote abonniert Entities: ${ids ? ids.length : "alle"}`); // 0.9.31: zeigt, wann die Remote uns anspricht
  if (!ids || ids.includes(ID.info)) pushInfo(true);
  if (setupBusyUntil > Date.now()) setupBusyUntil = Math.min(setupBusyUntil, Date.now() + 10000); // Einrichtung fertig (Issue 2); 0.9.25: 10 s statt 3 s, die Remote lädt danach noch Entities (Test-Labor)
});
// 0.9.7: Stromsparen statt eigener EnterStandby/ExitStandby-Handler. Bei „dunkel“ nur Takte seltener; bei „schlaf“ wird
// NICHTS getrennt – die Apple-Home-Zentrale soll die Bridge erreichen, sobald die Remote wieder läuft.
strom = stromsparen({
  api, uc, log, name: "Home Bridge", version: info.version,
  remote: (process.env.UC_CORE_URL || "http://127.0.0.1").replace(/^https?:\/\//, ""), // Test: Schein-Remote
  stufe: () => (cfg.stromsparen === "aus" ? "aus" : "normal"),
  schluessel: () => cfg.apiKey || "",
  // nach Tiefschlaf Zustände auffrischen. 0.9.31: Dauer und Anzahl protokollieren – das ist unsere einzige
  // Nachholarbeit beim Auftauen (ein Aufruf je Entity, nacheinander). Erst messen, dann allenfalls verzögern.
  wach: (von) => {
    if (von !== "schlaf") return;
    const ids = [...live.watch], t0 = Date.now();
    live.watchIds(ids).then(() => log(`Zustände nach dem Aufwachen aufgefrischt: ${ids.length} in ${Date.now() - t0} ms`))
      .catch((e) => log(`Zustände nach dem Aufwachen: ${ids.length} angefragt, abgebrochen nach ${Date.now() - t0} ms – ${e.message}`));
  },
});
api.init(info, setupHandler);

// ---------- Lebenszeichen alle 5 min (0.2.7, Akku): Speicher, CPU, „LÜCKE“ = Plugin war angehalten ----------
const BEAT_MS = 5 * 60000;
let lastBeat = Date.now(), lastCpu = process.cpuUsage(), lastTick = Date.now(), beatSkips = 0;
setInterval(() => {
  const now = Date.now(), tickGap = (now - lastTick) / 1000, gapped = tickGap > BEAT_MS * 1.5 / 1000;
  lastTick = now;
  if (!awake() && !gapped && ++beatSkips < 3) return; // 0.9.7: Display dunkel → nur alle 15 min
  beatSkips = 0;
  const gap = (now - lastBeat) / 1000, cpu = process.cpuUsage(lastCpu);
  lastBeat = now; lastCpu = process.cpuUsage();
  const m = process.memoryUsage();
  const pct = ((cpu.user + cpu.system) / 1000 / (gap * 1000) * 100).toFixed(1);
  log(`${gapped ? `LÜCKE ${Math.round(tickGap)} s – Plugin war angehalten! · ` : ""}Strom ${strom?.zustand || "?"} · Lebenszeichen · Speicher ${(m.rss / 1048576).toFixed(1)} MB · CPU ${pct} % · ${paired ? "gekoppelt" : "nicht gekoppelt"} · Home-Verbindungen ${conns} · Live ${live.connected ? "verbunden" : "aus"}`);
}, BEAT_MS);

// ---------- Konfigurator im Heimnetz: http://<Remote>:9561 ----------
let targetCache = { at: 0, list: [] };
async function getTargets(force) {
  if (!cfg.apiKey) return [];
  if (!force && Date.now() - targetCache.at < 300000) return targetCache.list;
  try { targetCache = { at: Date.now(), list: await remote.targets(cfg.apiKey, L) }; } catch (e) { log("Makro-Liste:", e.message); }
  return targetCache.list;
}
let fnCache = { at: 0, functions: [], players: [], tv: false };
async function getFunctions(force) {
  if (!cfg.apiKey) return fnCache;
  if (!force && Date.now() - fnCache.at < 300000) return fnCache;
  try { fnCache = { at: Date.now(), ...(await remote.remoteFunctions(cfg.apiKey, L, String(cfg.tvEntity || "").split(".")[0])) }; } catch (e) { log("Funktionen der Remote:", e.message); }
  return fnCache;
}
let lastUpd = { text: `${info.version}`, newer: false };
function logTail(n) {
  try { return fs.readFileSync(LOGFILE, "utf8").trimEnd().split("\n").filter((l) => !/Verbindung (von|zu)|Lebenszeichen/.test(l)).slice(-n); } catch { return []; }
}
const readBody = (req) => new Promise((resolve) => {
  let b = ""; req.on("data", (c) => { b += c; if (b.length > 1e5) req.destroy(); });
  req.on("end", () => { try { resolve(JSON.parse(b || "{}")); } catch { resolve({}); } });
});
// Seite mit den Texten der eingestellten Sprache ausliefern (Platzhalter /*TEXTS*/ im HTML)
function page(file, req) {
  // Webseite: selbst gewählte Sprache, sonst die der Remote, sonst die des Browsers
  const al = String(req?.headers?.["accept-language"] || "").slice(0, 2).toLowerCase();
  const WL = cfg.lang !== "auto" ? cfg.lang : i18n.LANGS.includes(cfg.remoteLang) ? cfg.remoteLang : i18n.LANGS.includes(al) ? al : "en";
  const html = fs.readFileSync(path.join(__dirname, "web", file), "utf8");
  return html.replace("/*TEXTS*/", `window.T = ${JSON.stringify(i18n.webTexts(WL))}; window.LANG = ${JSON.stringify(WL)};`).replace('<html lang="de">', `<html lang="${WL}">`);
}
// ---------- 0.9.19: Speichern (einzeln oder alles zusammen) – geben zurück, ob ein Neustart nötig ist ----------
function applySwitches(input) {
  let next = Math.max(0, ...cfg.homeSwitches.map((x) => x.n)) + 1;
  const list = input.slice(0, 100).map((x) => ({ n: Number.isInteger(x.n) && x.n > 0 ? x.n : next++, name: String(x.name || "").trim().slice(0, 40) }))
    .filter((x) => x.name);
  const same = JSON.stringify(list) === JSON.stringify(cfg.homeSwitches);
  const keep = new Set(list.map((x) => x.n));
  for (const k of Object.keys(cfg.actions)) if (!keep.has(+k)) delete cfg.actions[k];
  for (const k of Object.keys(cfg.links)) if (!keep.has(+k)) delete cfg.links[k];
  for (const k of Object.keys(cfg.momentary)) if (!keep.has(+k)) delete cfg.momentary[k];
  cfg.homeSwitches = list; saveCfg();
  log(`Home-Schalter gespeichert (${list.length}): ${list.map((x) => x.name).join(", ") || "keine"}`);
  return !same;
}
async function applyExpose(ids) {
  const before = JSON.stringify(cfg.expose.map((f) => f.id));
  const fns = (await getFunctions(true)).functions;
  const keepOld = cfg.expose.filter((f) => ids.includes(f.id) && !fns.some((x) => x.id === f.id)); // gerade nicht lesbar → behalten
  cfg.expose = [...fns.filter((f) => ids.includes(f.id)), ...keepOld].slice(0, 100);
  saveCfg();
  log(`Funktionen für Apple Home (${cfg.expose.length}): ${cfg.expose.map((f) => f.id).join(", ") || "keine"}`);
  return JSON.stringify(cfg.expose.map((f) => f.id)) !== before;
}
function applySettings(b) {
  let restartNeeded = false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(b.box || "") && b.box !== cfg.box) { cfg.box = b.box; try { adb?.close(); } catch { /* egal */ } adb = null; }
  if (typeof b.updateUrl === "string" && b.updateUrl.trim() !== cfg.updateUrl) { cfg.updateUrl = b.updateUrl.trim(); autoUpdateMsg = ""; cfg.rejectedVersion = ""; setTimeout(() => autoUpdate(true), 3000); } // neuer Link → gleich nachsehen
  if (["ciao", "bonjour-hap", "avahi"].includes(b.advertiser) && b.advertiser !== cfg.advertiser) { cfg.advertiser = b.advertiser; restartNeeded = true; }
  if ((b.lang === "auto" || i18n.LANGS.includes(b.lang)) && b.lang !== cfg.lang) { cfg.lang = b.lang; restartNeeded = true; }
  if (typeof b.tvEntity === "string" && /^[\w.\-]*$/.test(b.tvEntity) && b.tvEntity !== cfg.tvEntity) {
    cfg.tvEntity = b.tvEntity; restartNeeded = true;
    // 0.9.34: Die gewählte Anzeige bestimmt, ob es TV-Funktionen gibt – leer heisst aus. Ein ausdrücklich
    // gesetztes Häkchen weiter unten sticht das wieder (b.tvOn wird nach dieser Zeile ausgewertet).
    cfg.tvOn = !!cfg.tvEntity;
  }
  if (b.adDelay !== undefined && Number.isFinite(+b.adDelay)) cfg.adDelay = Math.min(30, Math.max(0, +b.adDelay));
  if (typeof b.tvOn === "boolean" && b.tvOn !== BT) { cfg.tvOn = b.tvOn; restartNeeded = true; }
  if (["normal", "aus"].includes(b.stromsparen) && b.stromsparen !== cfg.stromsparen) { cfg.stromsparen = b.stromsparen; strom?.neuStarten(); }
  saveCfg(); log("Einstellungen gespeichert:", { box: cfg.box, updateUrl: cfg.updateUrl, advertiser: cfg.advertiser, lang: cfg.lang, tvEntity: cfg.tvEntity, adDelay: cfg.adDelay, tvOn: cfg.tvOn, stromsparen: cfg.stromsparen });
  return restartNeeded;
}
require("http").createServer(async (req, res) => {
  const u = new URL(req.url || "/", "http://x");
  const text = (s) => { res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }); res.end(s); };
  const json = (o) => { res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(o)); };
  const html = (s) => { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(s); };
  if (strom?.http(req, res)) return; // 0.9.7: GET /energie.json (Selbstmessung, keine persönlichen Daten)
  // Zugangscode
  if (u.pathname === "/api/login" && req.method === "POST") {
    const b = await readBody(req);
    if (!checkCode(b.code)) { log("Konfigurator: falscher Zugangscode von", req.socket.remoteAddress); await new Promise((r) => setTimeout(r, 1500)); return json({ ok: false }); }
    res.setHeader("Set-Cookie", `ah=${authToken()}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict`);
    return json({ ok: true });
  }
  if (u.pathname === "/info" && cfg.webCode && !authed(req)) return json({ version: info.version, paired });
  if (u.pathname !== "/qr.js" && !authed(req)) {
    if (u.pathname.startsWith("/api/")) { res.writeHead(401, { "Content-Type": "application/json" }); return res.end('{"login":true}'); }
    return html(page("login.html", req));
  }
  if (u.pathname === "/" || u.pathname === "/test") return html(page("test.html", req));
  if (u.pathname === "/qr.js") { // QR-Code-Erzeuger für die Kopplung (qrcode-generator, MIT)
    res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
    return res.end(fs.readFileSync(require.resolve("qrcode-generator")));
  }
  if (u.pathname === "/api/state") {
    const refresh = u.searchParams.has("refresh");
    const fns = await getFunctions(refresh);
    return json({
      version: info.version, paired, pin: cfg.pin, apiKey: !!cfg.apiKey, webCode: !!cfg.webCode, lang: L, langs: { auto: i18n.t(i18n.WEB, "langAuto", L), ...i18n.LANG_NAMES },
      playing: !state.paused, ad: state.ad,
      switches: Object.entries(homeSw).map(([n, h]) => ({ n: +n, name: h.name, on: !!state.home[n], action: cfg.actions[n] || { on: "", off: "" }, link: cfg.links[n] || "", momentary: !!cfg.momentary[n] })),
      keys: BT ? BOX_KEYS : {}, targets: await getTargets(refresh), log: logTail(40), live: live.connected,
      tvOn: BT, tvFound: fns.tv,
      tv: { state: bt.stable || bt.st, line: bt.line, ad: bt.ad, forced: bt.forced, film: bt.film, kind: bt.kind, events: lastEvents, players: fns.players },
      expose: cfg.expose.map((f) => f.id),
      functions: fns.functions.map((f) => ({ id: f.id, kind: f.kind, group: f.group, name: remote.nameOf(f.name, L) || fnKind(f) })),
      setupURI: bridge.setupURI(),
      settings: { stromsparen: cfg.stromsparen, box: cfg.box, updateUrl: cfg.updateUrl, advertiser: cfg.advertiser, lang: cfg.lang, remoteLang: cfg.remoteLang, tvEntity: cfg.tvEntity, adDelay: cfg.adDelay, tvOn: BT },
      update: refresh ? (lastUpd = await updateInfo()) : lastUpd,
    });
  }
  if (req.method === "POST" && u.pathname.startsWith("/api/")) {
    const b = await readBody(req);
    if (u.pathname === "/api/home") { setHome(+b.n, !!b.on, "Konfigurator"); return json({ ok: true }); }
    if (u.pathname === "/api/play") {
      state.paused = !b.on; play.updateCharacteristic(C.On, !!b.on); log(`TV → ${b.on ? "Play" : "Pause"} (von Konfigurator)`);
      boxKey(b.on ? KEY.PLAY : KEY.PAUSE); return json({ ok: true });
    }
    if (u.pathname === "/api/adstart") { testAd("Konfigurator"); return json({ ok: true }); }
    if (u.pathname === "/api/action" && homeSw[+b.n]) {
      // 0.9.11: Box-Tasten nur aus der festen Liste (dieselbe, die TV-Box-Integration über /taste annimmt)
      const ok = (x) => (typeof x === "string" && /^(|key:\d+|(macro|act_on|act_off):[\w.\-]+)$/.test(x) && (!x.startsWith("key:") || BOX_KEYS[x.slice(4)]) ? x : "");
      cfg.actions[+b.n] = { on: ok(b.on), off: ok(b.off) }; saveCfg();
      log(`Aktion für „${homeSw[+b.n].name}“ gespeichert: ein = ${cfg.actions[+b.n].on || "nichts"}, aus = ${cfg.actions[+b.n].off || "nichts"}`);
      return json({ ok: true });
    }
    // 0.9.19 (Issue 4): Schalter, Funktionen und Einstellungen gemeinsam speichern – EIN Neustart. Vorher startete jedes
    // Speichern einzeln neu, und ungespeicherte Änderungen in den anderen Bereichen gingen verloren.
    if (u.pathname === "/api/saveall") {
      let r = false;
      if (Array.isArray(b.list)) r = applySwitches(b.list) || r;
      if (Array.isArray(b.ids)) r = (await applyExpose(b.ids)) || r;
      if (b.settings && typeof b.settings === "object") r = applySettings(b.settings) || r;
      if (r) { log("Gespeichert → Neustart"); setTimeout(restart, 1500); }
      return json({ ok: true, restart: r });
    }
    if (u.pathname === "/api/switches" && Array.isArray(b.list)) { const r = applySwitches(b.list); if (r) setTimeout(restart, 1500); return json({ ok: true, restart: r }); }
    if (u.pathname === "/api/expose" && Array.isArray(b.ids)) { const r = await applyExpose(b.ids); if (r) setTimeout(restart, 1500); return json({ ok: true, restart: r }); }
    if (u.pathname === "/api/settings") { const r = applySettings(b); if (r) setTimeout(restart, 1500); return json({ ok: true, restart: r }); }
    if (u.pathname === "/api/apikey") { const k = await makeApiKey(String(b.pin || "").trim()); return json({ ok: !!k, restart: k === "restart" }); }
    if (u.pathname === "/api/update") {
      try { const r = await installUpdate(); return json({ ok: true, ...r, restart: r.status === "installed" }); }
      catch (e) { return json({ ok: false, error: e.message }); }
    }
    if (u.pathname === "/api/reset" && b.confirm === "RESET") { resetPairing(); return json({ ok: true, restart: true }); }
    if (u.pathname === "/api/momentary" && homeSw[+b.n]) {
      if (b.on) cfg.momentary[+b.n] = true; else delete cfg.momentary[+b.n];
      saveCfg(); log(`„${homeSw[+b.n].name}“ ist ${b.on ? "jetzt ein Taster (geht nach 1 s aus)" : "wieder ein normaler Schalter"}`);
      return json({ ok: true });
    }
    if (u.pathname === "/api/link" && homeSw[+b.n]) {
      const id = typeof b.activity === "string" && /^[\w.\-]*$/.test(b.activity) ? b.activity : "";
      if (id) { cfg.links[+b.n] = id; live.watchIds([id]).catch(() => {}); } else delete cfg.links[+b.n];
      saveCfg(); linkHold[+b.n] = 0;
      log(`„${homeSw[+b.n].name}“ folgt ${id ? "Aktivität " + id : "keiner Aktivität mehr"}`);
      return json({ ok: true });
    }
  }
  if (u.pathname === "/log") {
    let out = "";
    for (const f of [LOGFILE + ".1", LOGFILE]) { try { out += fs.readFileSync(f, "utf8"); } catch { /* fehlt */ } }
    return text(out.slice(-200000));
  }
  // 0.9.0: Diagnose für Fehlermeldungen – nichts Geheimes, Adressen und Codes unkenntlich
  if (u.pathname === "/api/diagnose") {
    const redact = (x) => String(x).replace(/\b\d{3}-\d{2}-\d{3}\b/g, "***-**-***").replace(/\b\d{4}-\d{4}\b/g, "****-****").replace(/X-HM:\/\/\S+/g, "X-HM://***")
      .replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, "x.x.x.x").replace(/([0-9A-F]{2}:){5}[0-9A-F]{2}/gi, "**:**:**:**:**:**");
    const m = process.memoryUsage();
    // 0.9.12 (Beta-Meldeweg): Modell/Firmware der Remote und die letzten Fehler mit Zeit oben, damit niemand das Protokoll lesen muss
    const remoteDev = await remote.remoteInfo(cfg.apiKey).catch(() => ({}));
    const ERR = /fehlgeschlagen|Fehler|nicht (gesendet|verfügbar|lesbar|erzeugt)|antwortet nicht|getrennt|Plugin beendet|Abstürze|LÜCKE|AUTH_TIMEOUT|ECONN|Prüfsumme|Error/i;
    const d = {
      created: new Date().toISOString(), driver: info.driver_id, version: info.version, node: process.version, arch: process.arch,
      remote: remoteDev, // z. B. model, os (Firmware), core, api – ohne Seriennummer/Namen/Adressen
      paired_with_apple_home: paired,
      recent_errors: logTail(2000).filter((l) => ERR.test(l) && !/Plugin beendet \(Code 0\b/.test(l)).slice(-20).map(redact),
      uptime_s: Math.round((Date.now() - T0) / 1000), rss_mb: +(m.rss / 1048576).toFixed(1), lang: L, paired, homeConnections: conns,
      accessories: Object.keys(bridge.bridgedAccessories).length, advertiser: cfg.advertiser, apiKey: !!cfg.apiKey, webCode: !!cfg.webCode,
      live: live.connected, tvOn: BT, tvEntity: cfg.tvEntity, adDelay: cfg.adDelay, box: cfg.box ? "set" : "empty",
      tv: { state: bt.stable || bt.st, line: bt.line, ad: bt.ad }, updateUrl: cfg.updateUrl ? "set" : "empty",
      homeSwitches: cfg.homeSwitches.length, actions: Object.keys(cfg.actions).length, links: Object.keys(cfg.links).length,
      momentary: Object.keys(cfg.momentary).length, expose: cfg.expose.map((f) => `${f.kind}:${f.entity}`),
      energie: strom?.bericht(), // 0.9.7
      log: logTail(300).map(redact),
    };
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="home-bridge-diagnose-${new Date().toISOString().slice(0, 10)}.json"` });
    return res.end(JSON.stringify(d, null, 2));
  }
  if (u.pathname === "/info") {
    // 0.9.30: Der Kopplungscode steht hier nur, solange er zum Koppeln gebraucht wird (noch nicht gekoppelt).
    // Ist die Bridge gekoppelt, gehört er nicht in eine Auskunftsseite – wie in der Diagnose, die ihn nie zeigt.
    // Auf der Einstellungsseite (/api/state) steht er weiterhin; das ist der Ort, wo man ihn sucht.
    const m = process.memoryUsage();
    return json({ version: info.version, node: process.version, arch: process.arch, ...(paired ? {} : { pin: cfg.pin }), paired, advertiser: cfg.advertiser, lang: L,
      uptime_s: Math.round((Date.now() - T0) / 1000), rss_mb: +(m.rss / 1048576).toFixed(1), conns, live: live.connected,
      tvOn: BT, tv: { state: bt.stable || bt.st, line: bt.line, ad: bt.ad }, home: state.home });
  }
  res.writeHead(404); res.end();
}).on("error", (e) => log("Konfigurator nicht verfügbar:", e.message)).listen(WEB_PORT);

log(`${info.name.de} ${info.version} gestartet (Node ${process.version}, ${process.arch}, hap-nodejs ${hap.HAPLibraryVersion()}, Sprache ${L}), Konfiguration: ${CFGFILE}`);
publish();
startLive();
process.on("SIGTERM", async () => { live.stop(); try { await bridge.unpublish(); } catch { /* egal */ } process.exit(0); });
