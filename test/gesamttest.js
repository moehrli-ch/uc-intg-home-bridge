"use strict";
// Gesamttest (nicht im Paket): gegen ein lokal gestartetes Plugin + test/schein-remote.js. Normal über `npm test` (test/run.js).
// Braucht hap-controller (npm install hap-controller, Pfad über NODE_PATH). Ablauf wie bei einem neuen Nutzer:
// API-Schlüssel → TV erkannt → Funktionen wählen → koppeln wie ein iPhone → Ereignisse und Befehle prüfen.
// Von Hand: NODE_PATH=<ordner mit hap-controller>/node_modules node test/gesamttest.js <konfig-ordner des Plugins>
// nur der IP-Teil von hap-controller – der Bluetooth-Teil bräuchte native Bausteine (noble), die CI nicht baut
const HttpClient = require("hap-controller/lib/transport/ip/http-client").default;
const http = require("http");
const fs = require("fs");
const path = require("path");
const i18n = require(path.join(__dirname, "..", "src", "i18n.js"));
const CFG = path.join(process.argv[2], "applehome-test.json");
const TVID = "tvdienst_demo.main.tv"; // erfundene Kennung des Schein-Dienstes (test/schein-remote.js)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const req = (method, url, body) => new Promise((ok, no) => {
  const r = http.request(url, { method, headers: { "Content-Type": "application/json" } }, (res) => { let t = ""; res.on("data", (c) => (t += c)); res.on("end", () => { try { ok(JSON.parse(t)); } catch { ok(t); } }); });
  r.on("error", no); r.on("response", (res) => res.on("error", no)); if (body) r.write(JSON.stringify(body)); r.end();
});
// Ports wie in test/run.js (Umgebungsvariablen), Standard = Werte auf der Remote
const PORT = { web: +process.env.HB_WEB_PORT || 9561, hap: +process.env.HB_HAP_PORT || 51826, intg: +process.env.UC_INTEGRATION_HTTP_PORT || 9560, mock: +process.env.MOCK_PORT || 8799 };
const P = `http://127.0.0.1:${PORT.web}`, M = `http://127.0.0.1:${PORT.mock}`;
const push = (id, a) => req("GET", `${M}/mock/push?id=${id}&a=${encodeURIComponent(JSON.stringify(a))}`);
// wartet auf den Neustart: neuer Prozess = Laufzeit kleiner als beim Auslösen (+ vergangene Zeit)
const startOf = async () => { const x = await req("GET", P + "/info"); return Date.now() - x.uptime_s * 1000; };
const waitUp = async (before) => {
  for (let i = 0; i < 80; i++) {
    try { if ((await startOf()) > before + 1500) { await sleep(800); return; } } catch { /* gerade weg */ }
    await sleep(250);
  }
  throw new Error("kein Neustart erkannt");
};
let fails = 0;
const check = (ok, text) => { console.log(ok ? "  ✅" : "  ❌", text); if (!ok) fails++; };
// Einrichtung wie die Remote (WebSocket 9560): Formular holen, PIN eintragen → Ergebnis-Zustand (OK/ERROR + Fehler)
// Formular der Einrichtung holen (reconfigure=false = Integration neu hinzugefügt) → Feld-IDs
const setupForm = (reconfigure) => new Promise((ok, no) => {
  const WebSocket = require(path.join(__dirname, "..", "node_modules", "ws"));
  const ws = new WebSocket(`ws://127.0.0.1:${PORT.intg}`);
  const tm = setTimeout(() => { ws.close(); no(new Error("kein Formular")); }, 15000);
  ws.on("open", () => ws.send(JSON.stringify({ kind: "req", id: 1, msg: "setup_driver", msg_data: { reconfigure, setup_data: {} } })));
  ws.on("message", (m) => { const j = JSON.parse(m); const s = j.msg_data?.require_user_action?.input?.settings; if (s) { clearTimeout(tm); ws.send(JSON.stringify({ kind: "event", msg: "abort_driver_setup", msg_data: { error: "USER_ABORT" } })); setTimeout(() => ws.close(), 200); ok(Object.assign(s.map((x) => x.id), { raw: s })); } });
});
// 0.9.29: Den ganzen Weg durch die Einrichtung mitschreiben – welche Seiten kommen, mit welchen Feldern?
// `antworten(ids)` liefert die Werte je Seite. Prüft die Aufteilung aus 0.9.27/0.9.28 (kurze Seiten, Issue 4).
const setupWalk = (antworten) => new Promise((ok, no) => {
  const WebSocket = require(path.join(__dirname, "..", "node_modules", "ws"));
  const ws = new WebSocket(`ws://127.0.0.1:${PORT.intg}`); let id = 1; const seiten = [];
  const send = (msg, data) => ws.send(JSON.stringify({ kind: "req", id: id++, msg, msg_data: data }));
  const tm = setTimeout(() => { ws.close(); no(new Error("Einrichtung antwortet nicht")); }, 20000);
  ws.on("open", () => send("setup_driver", { reconfigure: true, setup_data: {} }));
  ws.on("message", (m) => {
    const j = JSON.parse(m); if (j.msg !== "driver_setup_change") return;
    const ua = j.msg_data?.require_user_action;
    if (ua?.input) {
      const felder = ua.input.settings || [];
      seiten.push(Object.assign(felder.map((x) => x.id), { raw: felder }));
      send("set_driver_user_data", { input_values: antworten(felder.map((x) => x.id)) || {} });
    } else if (j.msg_data?.state === "OK" || j.msg_data?.state === "ERROR") { clearTimeout(tm); ws.close(); ok({ seiten, state: j.msg_data.state }); }
  });
  ws.on("error", no);
});
const setupWith = (pin, subscribe = false) => new Promise((ok, no) => {
  const WebSocket = require(path.join(__dirname, "..", "node_modules", "ws"));
  const ws = new WebSocket(`ws://127.0.0.1:${PORT.intg}`); let id = 1; const steps = [];
  const send = (msg, data) => ws.send(JSON.stringify({ kind: "req", id: id++, msg, msg_data: data }));
  // subscribe: wie die Remote nach der Einrichtung die Entities abonnieren (gibt den aufgeschobenen Neustart frei)
  const done = (r) => { r.steps = steps; clearTimeout(tm); if (subscribe && r.state === "OK") { send("subscribe_events", { entity_ids: ["applehome_info"] }); setTimeout(() => { ws.close(); ok(r); }, 300); } else { ws.close(); ok(r); } };
  const tm = setTimeout(() => { ws.close(); no(new Error("Einrichtung antwortet nicht")); }, 15000);
  ws.on("open", () => send("setup_driver", { reconfigure: true, setup_data: {} }));
  ws.on("message", (m) => {
    const j = JSON.parse(m);
    if (j.msg !== "driver_setup_change") return;
    const ids = (j.msg_data?.require_user_action?.input?.settings || []).map((x) => x.id);
    if (j.msg_data?.require_user_action) steps.push(ids.includes("skipPin") ? "pin" : ids.includes("skipPair") ? "pair" : "start");
    // 0.9.24: Einrichtung in Schritten – Schritt „PIN“ ohne PIN überspringen, Schritt „Koppeln“ mit „Später koppeln“
    if (ids.includes("skipPin")) send("set_driver_user_data", { input_values: { pin2: "", skipPin: "true" } });
    else if (ids.includes("skipPair")) send("set_driver_user_data", { input_values: { skipPair: steps.filter((x) => x === "pair").length > 1 ? "true" : "false" } });
    else if (j.msg_data?.require_user_action) send("set_driver_user_data", { input_values: { pin } });
    else if (j.msg_data?.state === "OK" || j.msg_data?.state === "ERROR") done(j.msg_data);
  });
  ws.on("error", no);
});

(async () => {
  let st = await req("GET", P + "/api/state?refresh");
  check(!st.tvOn && st.switches.length === 0, `frisch: ohne TV, kein automatischer Home-Schalter (Issue 4) (Sprache ${st.lang})`);
  const bad = await setupWith("9999");
  check(bad.state === "ERROR" && bad.error === "AUTHORIZATION_ERROR", `Einrichtung mit falscher PIN → Fehler auf der Remote (${bad.state} ${bad.error || ""})`);
  check(!(await req("GET", P + "/api/state")).apiKey, "falsche PIN → kein Schlüssel gespeichert");
  const form0 = await setupForm(true);
  // 0.9.27/0.9.28 (Issue 4): Seite 1 ist bewusst kurz – nur QR-Feld und das Häkchen „Weitere Einstellungen“.
  // Kopplungscode und Status stehen IM QR-Feld unter dem Bild, damit bei kleinen Fenstern oben höchstens die
  // Überschrift wegfällt (der Konfigurator zentriert die Seite; was oben heraussteht, ist nicht scrollbar).
  check(form0.join(",") === "qr,more", `Einrichtung vor dem Koppeln: nur QR-Feld und „Weitere Einstellungen“ (Issue 4) [${form0.join(",")}]`);
  const qrText = JSON.stringify(form0.raw.find((x) => x.id === "qr")?.field?.label?.value?.de || "");
  check(/!\[QR\]\(data:image\/gif/.test(qrText) && /\d{4}-\d{4}/.test(qrText), `Kopplungscode steht im QR-Feld unter dem Bild (Issue 4)`);
  const gif = Buffer.from((JSON.stringify(form0.raw).match(/data:image\/gif;base64,([A-Za-z0-9+/=]+)/) || [])[1] || "", "base64");
  check(!form0.includes("stromsparen") && !form0.includes("webCode") && !form0.includes("pin"), `Seltenes nicht auf Seite 1 (steht hinter „Weitere Einstellungen“) [${form0.join(",")}]`);
  // 0.9.27/0.9.28/0.9.29 (Issue 4): „Weitere Einstellungen“ sind zwei kurze Seiten, der Schritt „Koppeln“ zeigt nur
  // das QR-Feld und „Später koppeln“ – jede Seite muss kurz bleiben, sonst schneidet der Konfigurator oben ab.
  const weg = await setupWalk((ids) => ids.includes("more") ? { more: "true" }
    : ids.includes("pinMore") ? { pinMore: "" }
    : ids.includes("skipPin") ? { pin2: "", skipPin: "true" }
    : ids.includes("skipPair") ? { skipPair: "true" } : {});
  check(weg.seiten[1]?.join(",") === "moreInfo,pinMore,web", `Weitere Einstellungen Seite 1: Hinweis, PIN, Einstellungsseite [${weg.seiten[1]}]`);
  check(weg.seiten[2]?.join(",") === "webCode,stromsparen", `Weitere Einstellungen Seite 2: Zugangscode, Stromsparen [${weg.seiten[2]}]`);
  const koppelSeite = weg.seiten.find((x) => x.includes("skipPair"));
  check(koppelSeite?.join(",") === "qr,skipPair", `Schritt „Koppeln“: nur QR-Feld und „Später koppeln“ [${koppelSeite}]`);
  check(/Home Bridge/.test(JSON.stringify(koppelSeite?.raw.find((x) => x.id === "qr")?.label || "")), "Schritt „Koppeln“: Name der Bridge steht in der Überschrift (0.9.29)");
  check(weg.state === "OK", `Einrichtung über die weiteren Einstellungen läuft bis zum Ende (${weg.state})`);
  const noPin = await setupWith("");
  check(noPin.steps[1] === "pin" && noPin.state === "OK", `ohne PIN → Schritt „PIN fehlt“ statt stillem Abschluss (Issue 4) [${noPin.steps}]`);
  // 0.9.28: 165 px (vorher 264). Kleiner, damit die Seite auch in ein 538 px hohes Fenster passt; Ruhezone bleibt.
  check(gif.length > 10 && gif.readUInt16LE(6) >= 160 && gif.readUInt16LE(6) <= 200, `QR-Bild mit weisser Ruhezone, 160–200 px (${gif.length > 10 ? gif.readUInt16LE(6) : 0} px)`);
  // Einrichtung mit richtiger PIN wie auf der Remote: Sprache (de) und TV werden erkannt → Neustart nötig.
  // Der Neustart darf erst NACH dem Abschluss der Einrichtung kommen (Issue 2: sonst „Json deserialize error“)
  let t0 = await startOf();
  const good = await setupWith("0000");
  check(good.state === "OK" && good.steps.filter((x) => x === "pair").length === 2, `Einrichtung in Schritten: nicht gekoppelt → Schritt „Koppeln“ wiederholt, „Später koppeln“ schliesst ab (Issue 4) [${good.steps}]`);
  await sleep(4000); // Entity-Auswahl auf der Remote dauert – so lange darf kein Neustart kommen
  const stillSame = Math.abs((await startOf()) - t0) < 1500;
  await setupWith("", true); // Remote abonniert die Entities → Neustart nach 10 s
  check(good.state === "OK" && stillSame, `Einrichtung mit PIN schliesst ab, bevor das Plugin neu startet (Issue 2) [${good.state}]`);
  await waitUp(t0);
  st = await req("GET", P + "/api/state?refresh");
  check(!st.tvOn && st.apiKey, "API-Schlüssel erzeugt; ohne gewählte TV-Anzeige bleiben die TV-Funktionen aus (0.9.34)");
  t0 = await startOf();
  await req("POST", P + "/api/settings", { tvEntity: TVID }); // wie ein Nutzer, der seine TV-Anzeige auswählt
  await waitUp(t0);
  st = await req("GET", P + "/api/state?refresh");
  check(st.tvOn && st.settings.tvEntity === TVID, "TV-Anzeige gewählt → TV-Funktionen eingeschaltet (0.9.34)");
  const keyNames = await req("GET", M + "/mock/keys");
  check(keyNames.filter((n) => n.startsWith("Home Bridge for Remote 3")).length === 2 && keyNames.includes("Home Bridge for Remote 3") && keyNames.includes("Home Bridge for Remote 3 Fremd") && keyNames.length === 14,
    `alter Zugangsschlüssel von einer gelöschten Installation (Seite 2 der Liste) wird ersetzt, Notfall-Name mit Datum aufgeräumt, fremde Namen bleiben (#1)`);
  check(st.lang === (process.env.MOCK_LANG || "de_DE").slice(0, 2), `Sprache automatisch wie die Remote: ${st.lang}`);
  check(!st.functions.some((f) => f.id.startsWith("remote_home_bridge.")), "eigene Schalter der Home Bridge werden nicht als Funktion angeboten");
  check(st.functions.length >= 6, `Funktionen der Remote gelesen: ${st.functions.map((f) => f.name).join(", ")}`);
  t0 = await startOf(); await req("POST", P + "/api/expose", { ids: st.functions.map((f) => f.id) }); await waitUp(t0);
  st = await req("GET", P + "/api/state?refresh");
  const N = (k) => i18n.t(i18n.NAMES, k, st.lang);
  const cfg = JSON.parse(fs.readFileSync(CFG, "utf8"));
  const c = new HttpClient(cfg.username, "127.0.0.1", PORT.hap); await c.pairSetup(cfg.pin);
  const pd = c.getLongTermData();
  const map = {};
  for (const a of (await c.getAccessories()).accessories) {
    const chars = a.services.flatMap((s) => s.characteristics);
    const name = chars.find((ch) => ch.description === "Name")?.value;
    const main = chars.find((ch) => /^(On|Programmable Switch Event|Occupancy Detected)$/.test(ch.description));
    if (main) map[name] = `${a.aid}.${main.iid}`;
  }
  check(Object.keys(map).length === 16, `gekoppelt, ${Object.keys(map).length} Geräte: ${Object.keys(map).join(" | ")}`);
  if (st.lang === "de") check(map.Kino && !map.Cinema, "Name auf Deutsch, auch wenn die Remote de_DE liefert (Kino statt Cinema)");
  check(Object.keys(map).some((k) => k.startsWith(N("kindActivity"))), `Aktivität ohne Namen heisst „${N("kindActivity")}“ statt „?“`);
  const rev = Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
  let ev = [];
  const c2 = new HttpClient(cfg.username, "127.0.0.1", PORT.hap, pd);
  c2.on("event", (e) => { for (const ch of e.characteristics) ev.push(`${rev[`${ch.aid}.${ch.iid}`]}=${ch.value}`); });
  await c2.subscribeCharacteristics(Object.values(map));
  const got = (name, val) => ev.includes(`${name}=${val}`);
  const fn0 = (re) => Object.keys(map).find((k) => re.test(k));
  const BT = TVID;
  // 0.9.7/1.3: Stromsparen – gleich nach dem Koppeln (noch kein HomeKit-Befehl, der 60 s „wach“ hält)
  // warten, bis der Stromspar-Baustein seine Live-Verbindung hat (verbindet ~3 s nach dem Start)
  const strVerbunden = (t) => String(t).lastIndexOf("Stromsparen: Live-Meldungen der Remote verbunden") > String(t).lastIndexOf(" gestartet (");
  for (let i = 0; i < 60 && !strVerbunden(await req("GET", P + "/log")); i++) await sleep(250);
  await sleep(700); // Anmeldung am Kanal battery_status abwarten
  await req("GET", M + "/mock/power?mode=IDLE"); await sleep(800);
  let en = await req("GET", P + "/energie.json");
  check(en.zustand === "dunkel" && en.live_meldungen && !en.getrennt, `Display dunkel → Zustand ${en.zustand}, nichts getrennt`);
  ev = []; await c.setCharacteristics({ [map[fn0(/^Blu-ray$/)]]: true }); await sleep(1500);
  check(!ev.includes("Blu-ray=0"), `Aktivität startet (RUNNING → ON): Schalter springt nicht kurz auf aus (Issue 3) [${ev.filter((x) => x.startsWith("Blu-ray")).join(" ")}]`);
  en = await req("GET", P + "/energie.json");
  check(ev.some((x) => x === "Blu-ray=1") && en.zustand === "wach", `bei dunklem Display: Apple Home schaltet (Blu-ray an) und gilt 60 s als „wach“ (${en.zustand})`);
  await req("GET", M + "/mock/power?mode=NORMAL"); await sleep(500);
  en = await req("GET", P + "/energie.json");
  check(en.zustand === "wach" && en.plugin === "Home Bridge" && /^1\.\d+$/.test(en.baustein), `/energie.json: ${en.plugin}, Baustein ${en.baustein}, Zustand ${en.zustand}`);
  await c.setCharacteristics({ [map[fn0(/^Blu-ray$/)]]: false }); await sleep(600);

  ev = []; await push(BT, { media_artist: "8 RTL · Werbung noch 3:00" }); await sleep(3000);
  check(got(N("adStart"), 0) && got(N("adSensor"), 1), "Werbung beginnt → Taste + Sensor");
  ev = []; await push(BT, { media_artist: "8 RTL · Werbung in 14:00" }); await sleep(800);
  check(got(N("adEnd"), 0) && got(N("adSensor"), 0), "Werbung vorbei → Taste + Sensor aus");
  ev = []; await push(BT, { media_artist: "8 RTL · Werbung noch 2:00" }); await sleep(500); await push(BT, { media_artist: "8 RTL · Werbung übersprungen" }); await sleep(2500);
  check(!got(N("adStart"), 0), "kurzer Auto-Skip-Sprung wird nicht gemeldet");
  ev = []; await push(BT, { state: "PAUSED" }); await sleep(1500);
  check(got(N("pauseEvt"), 0) && got(N("pausedSensor"), 1) && got(N("play"), 0), "Pause → Taste, Sensor, Schalter TV aus");
  ev = []; await push(BT, { state: "PLAYING" }); await sleep(1500);
  check(got(N("playEvt"), 0) && got(N("play"), 1), "Play → Taste „Film läuft“, Schalter TV an");
  ev = []; await push(BT, { media_artist: "8 RTL · Pflicht-Werbung 0:20" }); await sleep(2800);
  check(got(N("forced"), 0), "Pflicht-Werbung → Taste");
  await push(BT, { media_artist: "8 RTL · Replay" }); await sleep(600);
  ev = []; await push(BT, { media_title: "Ziemlich beste Freunde", _film: true }); await sleep(2500);
  check(got(N("filmSensor"), 1), "Spielfilm beginnt → Sensor „Spielfilm läuft“ an");
  ev = []; await push(BT, { media_title: "Tagesschau", _film: false }); await sleep(2500);
  check(got(N("filmSensor"), 0), "Nachrichten → Sensor „Spielfilm läuft“ aus");
  const fn = (re) => Object.keys(map).find((k) => re.test(k));
  ev = []; await c.setCharacteristics({ [map[fn(/TV (Werbung überspringen|Skip ads)$/)]]: false }); await sleep(900);
  check(ev.some((x) => /TV (Werbung überspringen|Skip ads)=0/.test(x)), "Auto-Skip aus Apple Home ausschalten → Zustand kommt zurück");
  for (const re of [/^(Kino|Cinema)$/, /TV-Guide|TV guide/, /(Werbung jetzt überspringen|Skip ad now)/, /^Blu-ray$/]) await c.setCharacteristics({ [map[fn(re)]]: true });
  await sleep(1800);
  ev = []; await push("hue.main.lampe", { state: "ON" }); await sleep(600);
  check(ev.some((x) => /(Stehlampe|Floor lamp)=1/.test(x)), "Lampe an der Remote → Zustand in Apple Home");
  await c.setCharacteristics({ [map[N("play")]]: false }); await sleep(600);
  await c.setCharacteristics({ [map[N("play")]]: true }); await sleep(600);
  const tasten = await req("GET", M + "/mock/tasten");
  check(tasten.includes(127) && tasten.includes(126), `Schalter „${N("play")}“ → Pause/Play über TV-Box-Integration (/taste: ${tasten.join(", ")}), kein eigener Box-Schlüssel`);
  const form = await setupForm(false);
  check(form.includes("startOver") && !(await setupForm(true)).includes("startOver"), `Einrichtung nach Löschen: Feld „Neu beginnen“ angeboten (Issue 4) [${form.join(",")}]`);
  const subs = await req("GET", M + "/mock/subs");
  check(subs.length && subs.every((s) => !s.includes("all")) && subs.some((s) => s.includes("entity_media_player")),
    `Live-Kanäle sparsam (kein „all“): ${subs.map((s) => s.join("+")).join(" · ")}`);
  // 0.9.13: Update mit falscher Prüfsumme → Fehler im Protokoll / in der Diagnose
  await req("POST", P + "/api/settings", { updateUrl: M + "/upd/" });
  const upd = await req("POST", P + "/api/update", {});
  check(upd.ok === false, `Update mit falscher Prüfsumme wird abgelehnt (${upd.error || ""})`);
  await sleep(4000); // neuer Update-Link → automatische Prüfung nach 3 s (0.9.22)
  const plog = fs.readFileSync(path.join(process.argv[2], "plugin.log"), "utf8");
  check(/Update-Prüfung: Prüfsumme/.test(plog), "automatische Update-Prüfung nach neuem Link, falsche Prüfsumme abgelehnt");
  check(!!JSON.parse(fs.readFileSync(CFG, "utf8")).rejectedVersion, "Version mit falscher Prüfsumme gemerkt (wird nicht alle 5 min neu geladen, Regel 10)");
  // Regel 10: Doppelklick auf „Verbinden“ → nur EIN neuer Schlüssel
  const keys0 = (fs.readFileSync(path.join(process.argv[2], "plugin.log"), "utf8").match(/API-Schlüssel der Remote erzeugt/g) || []).length;
  const [k1, k2] = await Promise.all([req("POST", P + "/api/apikey", { pin: "0000" }), req("POST", P + "/api/apikey", { pin: "0000" })]);
  await sleep(500);
  const keys1 = (fs.readFileSync(path.join(process.argv[2], "plugin.log"), "utf8").match(/API-Schlüssel der Remote erzeugt/g) || []).length;
  check(k1.ok && k2.ok && keys1 - keys0 === 1, `Doppelklick „Verbinden“: ein Schlüssel statt zwei (${keys1 - keys0})`);
  const diag = await req("GET", P + "/api/diagnose");
  check(diag.recent_errors.some((l) => /Update fehlgeschlagen/.test(l)), "Diagnose: Update-Fehler steht in recent_errors");
  check(diag.remote?.os === "2.8.4" && diag.remote?.model_name === "Remote 3" && !/SN-SECRET|Remote im Wohnzimmer|UC-Remote3-ABC|10\.0\.0\.7/.test(JSON.stringify(diag)), `Diagnose: Remote ${diag.remote?.model_name} / Firmware ${diag.remote?.os}, ohne Seriennummer, Name, Adresse`);
  check(Array.isArray(diag.recent_errors) && diag.recent_errors.some((l) => /^\d{4}-\d\d-\d\dT.*nicht erzeugt/.test(l)), `Diagnose: letzte Fehler mit Zeit (${diag.recent_errors?.length})`);
  // 0.9.30: /info ist ohne Anmeldung erreichbar – der Kopplungscode steht dort nur, solange noch nicht gekoppelt ist.
  const infoGekoppelt = await req("GET", P + "/info");
  check(infoGekoppelt.paired === true && !("pin" in infoGekoppelt), `/info zeigt den Kopplungscode nicht mehr, wenn gekoppelt (Feld pin ${"pin" in infoGekoppelt ? "da" : "weg"})`);
  check(/^\d{3}-\d{2}-\d{3}$/.test(String((await req("GET", P + "/api/state")).pin || "")), "Einstellungsseite zeigt den Kopplungscode weiterhin (/api/state, Format der Home-App wird dort erst angezeigt)");
  check(!/\d{3}-\d{2}-\d{3}|\b\d{4}-\d{4}\b|X-HM:\/\/[0-9A-Z]|testkey/.test(JSON.stringify(diag)) && /^1\.\d+$/.test(diag.energie?.baustein || ""), "Diagnose ohne Code, Setup-Link und Schlüssel, mit Energie-Bericht");
  console.log(fails ? `\n❌ ${fails} Fehler` : "\n✅ alles bestanden (Befehle an die Schein-Remote: siehe deren Ausgabe)");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("FEHLER", e); process.exit(1); });
