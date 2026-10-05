"use strict";
// Gesamttest (nicht im Paket): gegen ein lokal gestartetes Plugin + test/schein-remote.js. Normal über `npm test` (test/run.js).
// Braucht hap-controller (npm install hap-controller, Pfad über NODE_PATH). Ablauf wie bei einem neuen Nutzer:
// API-Schlüssel → Blue TV erkannt → Funktionen wählen → koppeln wie ein iPhone → Ereignisse und Befehle prüfen.
// Von Hand: NODE_PATH=<ordner mit hap-controller>/node_modules node test/gesamttest.js <konfig-ordner des Plugins>
// nur der IP-Teil von hap-controller – der Bluetooth-Teil bräuchte native Bausteine (noble), die CI nicht baut
const HttpClient = require("hap-controller/lib/transport/ip/http-client").default;
const http = require("http");
const fs = require("fs");
const path = require("path");
const i18n = require(path.join(__dirname, "..", "src", "i18n.js"));
const CFG = path.join(process.argv[2], "applehome-test.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const req = (method, url, body) => new Promise((ok, no) => {
  const r = http.request(url, { method, headers: { "Content-Type": "application/json" } }, (res) => { let t = ""; res.on("data", (c) => (t += c)); res.on("end", () => { try { ok(JSON.parse(t)); } catch { ok(t); } }); });
  r.on("error", no); r.on("response", (res) => res.on("error", no)); if (body) r.write(JSON.stringify(body)); r.end();
});
const P = "http://127.0.0.1:9561";
const push = (id, a) => req("GET", `http://127.0.0.1:8799/mock/push?id=${id}&a=${encodeURIComponent(JSON.stringify(a))}`);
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

(async () => {
  let st = await req("GET", P + "/api/state?refresh");
  check(!st.bluetvOn && st.switches.length === 1, `frisch: ohne Blue TV, 1 Home-Schalter (Sprache ${st.lang})`);
  let t0 = await startOf(); await req("POST", P + "/api/apikey", { pin: "0000" }); await waitUp(t0);
  st = await req("GET", P + "/api/state?refresh");
  check(st.bluetvOn && st.apiKey, "API-Schlüssel erzeugt, Blue TV erkannt und eingeschaltet");
  check(st.lang === (process.env.MOCK_LANG || "de_DE").slice(0, 2), `Sprache automatisch wie die Remote: ${st.lang}`);
  check(st.functions.length >= 6, `Funktionen der Remote gelesen: ${st.functions.map((f) => f.name).join(", ")}`);
  t0 = await startOf(); await req("POST", P + "/api/expose", { ids: st.functions.map((f) => f.id) }); await waitUp(t0);
  st = await req("GET", P + "/api/state?refresh");
  const N = (k) => i18n.t(i18n.NAMES, k, st.lang);
  const cfg = JSON.parse(fs.readFileSync(CFG, "utf8"));
  const c = new HttpClient(cfg.username, "127.0.0.1", 51826); await c.pairSetup(cfg.pin);
  const pd = c.getLongTermData();
  const map = {};
  for (const a of (await c.getAccessories()).accessories) {
    const chars = a.services.flatMap((s) => s.characteristics);
    const name = chars.find((ch) => ch.description === "Name")?.value;
    const main = chars.find((ch) => /^(On|Programmable Switch Event|Occupancy Detected)$/.test(ch.description));
    if (main) map[name] = `${a.aid}.${main.iid}`;
  }
  check(Object.keys(map).length === 17, `gekoppelt, ${Object.keys(map).length} Geräte: ${Object.keys(map).join(" | ")}`);
  if (st.lang === "de") check(map.Kino && !map.Cinema, "Name auf Deutsch, auch wenn die Remote de_DE liefert (Kino statt Cinema)");
  check(Object.keys(map).some((k) => k.startsWith(N("kindActivity"))), `Aktivität ohne Namen heisst „${N("kindActivity")}“ statt „?“`);
  const rev = Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
  let ev = [];
  const c2 = new HttpClient(cfg.username, "127.0.0.1", 51826, pd);
  c2.on("event", (e) => { for (const ch of e.characteristics) ev.push(`${rev[`${ch.aid}.${ch.iid}`]}=${ch.value}`); });
  await c2.subscribeCharacteristics(Object.values(map));
  const got = (name, val) => ev.includes(`${name}=${val}`);
  const BT = "bluetv_swisscom.main.bluetv";

  ev = []; await push(BT, { media_artist: "8 RTL · Werbung noch 3:00" }); await sleep(3000);
  check(got(N("adStart"), 0) && got(N("adSensor"), 1), "Werbung beginnt → Taste + Sensor");
  ev = []; await push(BT, { media_artist: "8 RTL · Werbung in 14:00" }); await sleep(800);
  check(got(N("adEnd"), 0) && got(N("adSensor"), 0), "Werbung vorbei → Taste + Sensor aus");
  ev = []; await push(BT, { media_artist: "8 RTL · Werbung noch 2:00" }); await sleep(500); await push(BT, { media_artist: "8 RTL · Werbung übersprungen" }); await sleep(2500);
  check(!got(N("adStart"), 0), "kurzer Auto-Skip-Sprung wird nicht gemeldet");
  ev = []; await push(BT, { state: "PAUSED" }); await sleep(1500);
  check(got(N("pauseEvt"), 0) && got(N("pausedSensor"), 1) && got(N("play"), 0), "Pause → Taste, Sensor, Schalter Blue TV aus");
  ev = []; await push(BT, { state: "PLAYING" }); await sleep(1500);
  check(got(N("playEvt"), 0) && got(N("play"), 1), "Play → Taste „Film läuft“, Schalter Blue TV an");
  ev = []; await push(BT, { media_artist: "8 RTL · Pflicht-Werbung 0:20" }); await sleep(2800);
  check(got(N("forced"), 0), "Pflicht-Werbung → Taste");
  await push(BT, { media_artist: "8 RTL · Replay" }); await sleep(600);
  ev = []; await push(BT, { media_title: "Ziemlich beste Freunde", _film: true }); await sleep(2500);
  check(got(N("filmSensor"), 1), "Spielfilm beginnt → Sensor „Spielfilm läuft“ an");
  ev = []; await push(BT, { media_title: "Tagesschau", _film: false }); await sleep(2500);
  check(got(N("filmSensor"), 0), "Nachrichten → Sensor „Spielfilm läuft“ aus");
  const fn = (re) => Object.keys(map).find((k) => re.test(k));
  ev = []; await c.setCharacteristics({ [map[fn(/Blue TV (Werbung überspringen|Skip ads)$/)]]: false }); await sleep(900);
  check(ev.some((x) => /Blue TV (Werbung überspringen|Skip ads)=0/.test(x)), "Auto-Skip aus Apple Home ausschalten → Zustand kommt zurück");
  for (const re of [/^(Kino|Cinema)$/, /TV-Guide|TV guide/, /(Werbung jetzt überspringen|Skip ad now)/, /^Blu-ray$/]) await c.setCharacteristics({ [map[fn(re)]]: true });
  await sleep(1800);
  ev = []; await push("hue.main.lampe", { state: "ON" }); await sleep(600);
  check(ev.some((x) => /(Stehlampe|Floor lamp)=1/.test(x)), "Lampe an der Remote → Zustand in Apple Home");
  const diag = await req("GET", P + "/api/diagnose");
  check(!/\d{3}-\d{2}-\d{3}|X-HM:\/\/[0-9A-Z]|testkey/.test(JSON.stringify(diag)), "Diagnose ohne Code, Setup-Link und Schlüssel");
  console.log(fails ? `\n❌ ${fails} Fehler` : "\n✅ alles bestanden (Befehle an die Schein-Remote: siehe deren Ausgabe)");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error("FEHLER", e); process.exit(1); });
