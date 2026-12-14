"use strict";
// Mac-Testwerkzeug (nicht im Paket): Schein-Remote mit REST + WebSocket (entity_change) auf Port 8799.
// Spielt Blue TV (Player, Auto-Skip, „Werbung jetzt überspringen“, Beta-Guide), eine Aktivität, ein Makro, eine Hue-Lampe.
// Start: node test/schein-remote.js  · Plugin dazu mit UC_CORE_URL=http://127.0.0.1:8799 starten (macht test/run.js automatisch).
// Zustand ändern: http://127.0.0.1:8799/mock/push?id=<entity>&a=<JSON der Attribute>
const http = require("http");
const path = require("path");
const WebSocket = require(path.join(__dirname, "..", "node_modules", "ws"));

const E = {
  "bluetv_swisscom.main.bluetv": { entity_type: "media_player", name: { de: "Blue TV" }, features: ["play_pause"], attributes: { state: "PLAYING", media_artist: "8 RTL · Replay" } },
  "bluetv_swisscom.main.bluetv_autoskip": { entity_type: "switch", name: { de: "Werbung überspringen", en: "Skip ads" }, attributes: { state: "ON" } },
  "bluetv_swisscom.main.bluetv_skipnow": { entity_type: "button", name: { de: "Werbung jetzt überspringen", en: "Skip ad now" }, attributes: { state: "AVAILABLE" } },
  "bluetv_swisscom_beta.main.bluetv_v4": { entity_type: "media_player", name: { de: "Blue TV 0.4 (Beta)" }, features: ["guide"], attributes: { state: "ON" } },
  "uc.main.bluray": { entity_type: "activity", name: { de: "Blu-ray", en: "Blu-ray" }, attributes: { state: "OFF" } },
  "uc.main.ohnename": { entity_type: "activity", name: {}, attributes: { state: "OFF" } }, // 0.9.4: Remote ohne Namen (Test-Labor)
  "uc.main.kino": { entity_type: "macro", name: { de_DE: "Kino", en: "Cinema" }, attributes: {} },
  "remote_home_bridge.main.applehome_home1": { entity_type: "switch", name: { de: "Home 1" }, attributes: { state: "OFF" } }, // 0.9.12: eigene Entity
  "hue.main.lampe": { entity_type: "switch", name: { de: "Stehlampe", en: "Floor lamp" }, attributes: { state: "OFF" } },
};
const clients = new Set();
// 12 fremde Schlüssel + ein alter „Home Bridge for Remote 3“ (von einer früheren, gelöschten Installation) auf Seite 2
const keys = [...Array.from({ length: 12 }, (_, i) => ({ key_id: "f" + i, name: "Fremder Schlüssel " + i })), { key_id: "alt1", name: "Home Bridge for Remote 3" }, { key_id: "alt2", name: "Home Bridge for Remote 3 2026-10-10 15:41" }, { key_id: "f99", name: "Home Bridge for Remote 3 Fremd" }];
let power = "NORMAL";
// 0.9.8: Kanäle wie die echte Remote – „all“ oder entity_<typ>; power_mode_change über battery_status
const wants = (c, ch) => c.channels && (c.channels.has("all") || c.channels.has(ch));
const subs = [];
function push(id, attrs) {
  Object.assign(E[id].attributes, attrs);
  const m = JSON.stringify({ kind: "event", msg: "entity_change", msg_data: { entity_id: id, entity_type: E[id].entity_type, new_state: { attributes: attrs } } });
  for (const c of clients) if (wants(c, "entity_" + E[id].entity_type)) c.send(m);
}
const srv = http.createServer((req, res) => {
  let b = "";
  req.on("data", (c) => (b += c));
  req.on("end", () => {
    const u = new URL(req.url, "http://x");
    res.setHeader("Content-Type", "application/json");
    const list = (pred) => Object.entries(E).filter(pred).map(([id, e]) => ({ entity_id: id, integration_id: id.split(".").slice(0, 2).join("."), ...e }));
    if (u.pathname === "/api/pub/login") {
      if (JSON.parse(b || "{}").password === "9999") { res.statusCode = 401; return res.end('{"code":"UNAUTHORIZED"}'); } // falsche PIN
      res.setHeader("Set-Cookie", "id=abc; Path=/"); return res.end("{}");
    }
    if (u.pathname === "/api/pub/logout") return res.end("{}");
    // 0.9.14: Schlüssel wie die echte Remote – Liste seitenweise (limit, Standard 10), gleicher Name → 422 ALREADY_EXISTS
    // (Tester-Meldung #1: der alte Schlüssel stand auf Seite 2 und wurde darum nicht gelöscht)
    if (u.pathname === "/api/auth/api_keys" && req.method === "GET") {
      const limit = +u.searchParams.get("limit") || 10, page = +u.searchParams.get("page") || 1;
      return res.end(JSON.stringify(keys.slice((page - 1) * limit, page * limit)));
    }
    if (u.pathname === "/api/auth/api_keys" && req.method === "POST") {
      const name = JSON.parse(b || "{}").name;
      if (keys.some((k) => k.name === name)) { res.statusCode = 422; return res.end('{"code":"ALREADY_EXISTS","message":"Data already exists"}'); }
      keys.push({ key_id: "k" + keys.length + "x", name, scopes: ["configuration"] }); res.statusCode = 201; return res.end('{"api_key":"testkey"}');
    }
    const kd = u.pathname.match(/^\/api\/auth\/api_keys\/(.+)$/);
    if (kd && req.method === "DELETE") { const i = keys.findIndex((k) => k.key_id === decodeURIComponent(kd[1])); if (i >= 0) keys.splice(i, 1); return res.end("{}"); }
    if (u.pathname === "/mock/keys") return res.end(JSON.stringify(keys.map((k) => k.name)));
    // 0.9.12: Modell/Firmware (Seriennummer, Name und Adresse dürfen NICHT in die Diagnose)
    if (u.pathname === "/api/pub/version") return res.end(JSON.stringify({ device_name: "Remote im Wohnzimmer", hostname: "UC-Remote3-ABC123", address: "10.0.0.7", api: "0.20.0", core: "0.62.1", ui: "0.70.1", os: "2.8.4", model: "UCR3" }));
    if (u.pathname === "/api/system") return res.end(JSON.stringify({ model_name: "Remote 3", model_number: "UCR3", serial_number: "SN-SECRET-42", hw_revision: "rev2" }));
    if (u.pathname === "/api/cfg/localization") return res.end(JSON.stringify({ language_code: process.env.MOCK_LANG || "de_DE", country_code: "CH" }));
    if (u.pathname === "/api/intg/instances") return res.end(JSON.stringify([{ integration_id: "bluetv_swisscom.main", name: { de: "Swisscom Blue TV" } }, { integration_id: "bluetv_swisscom_beta.main", name: { de: "Swisscom Blue TV Beta" } }, { integration_id: "hue.main", name: { de: "Philips Hue" } }]));
    if (u.pathname === "/api/entities") return res.end(JSON.stringify(+u.searchParams.get("page") > 1 ? [] : list(() => true)));
    if (u.pathname === "/api/activities") return res.end(JSON.stringify(list(([, e]) => e.entity_type === "activity")));
    if (u.pathname === "/api/macros") return res.end(JSON.stringify(list(([, e]) => e.entity_type === "macro")));
    const m = u.pathname.match(/^\/api\/entities\/([^/]+)(\/command)?$/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      if (!E[id]) { res.statusCode = 404; return res.end("{}"); }
      if (!m[2]) return res.end(JSON.stringify({ entity_id: id, ...E[id] }));
      const c = JSON.parse(b || "{}").cmd_id;
      console.log("BEFEHL", id, c);
      // Aktivitäten wie die echte Remote: erst Zwischenzustand RUNNING, dann ON/OFF (Issue 3)
      if (c === "activity.on" || c === "activity.off") { setTimeout(() => push(id, { state: "RUNNING" }), 100); setTimeout(() => push(id, { state: c === "activity.on" ? "ON" : "OFF" }), 900); }
      if (c === "switch.on") setTimeout(() => push(id, { state: "ON" }), 300);
      if (c === "switch.off") setTimeout(() => push(id, { state: "OFF" }), 300);
      return res.end("{}");
    }
    // 0.9.7: Stromsparen – Display-Modus der Remote (NORMAL / IDLE / LOW_POWER / SUSPEND)
    if (u.pathname === "/api/system/power") return res.end(JSON.stringify({ mode: power }));
    if (u.pathname === "/mock/power") {
      power = u.searchParams.get("mode");
      const m = JSON.stringify({ kind: "event", msg: "power_mode_change", msg_data: { mode: power } });
      for (const c of clients) if (wants(c, "battery_status")) c.send(m);
      return res.end("{}");
    }
    // 0.9.13: Update-Quelle mit FALSCHER Prüfsumme (Diagnose muss den Fehler zeigen)
    if (u.pathname === "/upd/latest.json") return res.end(JSON.stringify({ version: "9.9.9", file: "remote_home_bridge-v9.9.9-aarch64.tar.gz" }));
    if (u.pathname === "/upd/remote_home_bridge-v9.9.9-aarch64.tar.gz") { res.setHeader("Content-Type", "application/gzip"); return res.end(Buffer.from("kein echtes Paket")); }
    if (u.pathname === "/upd/remote_home_bridge-v9.9.9-aarch64.tar.gz.sha256") { res.setHeader("Content-Type", "text/plain"); return res.end("0".repeat(64) + "  remote_home_bridge-v9.9.9-aarch64.tar.gz\n"); }
    if (u.pathname === "/mock/subs") return res.end(JSON.stringify(subs));
    if (u.pathname === "/mock/tasten") return res.end(JSON.stringify(tasten));
    if (u.pathname === "/mock/push") { push(u.searchParams.get("id"), JSON.parse(u.searchParams.get("a"))); return res.end("{}"); }
    res.statusCode = 404; res.end("{}");
  });
});
new WebSocket.Server({ server: srv, path: "/ws" }).on("connection", (ws, req) => {
  console.log("WS verbunden, Anmeldung:", req.headers.authorization ? "Bearer …" : "keine");
  clients.add(ws); ws.on("close", () => clients.delete(ws));
  ws.on("message", (d) => {
    try { const j = JSON.parse(d); if (j.msg === "subscribe_events") { ws.channels = new Set(j.msg_data?.channels || []); subs.push([...ws.channels]); } } catch { /* egal */ }
  });
});
const MOCK_PORT = +process.env.MOCK_PORT || 8799, TVBOX_PORT = +process.env.TVBOX_PORT || 9556;
srv.listen(MOCK_PORT, () => console.log("Schein-Remote auf Port " + MOCK_PORT));
// Blue-TV-Plugin ab 0.5.3: /now mit Sendungsart (Test: Attribut _film beim Push setzen)
const tasten = []; // 0.9.9: über /taste gesendete Box-Tasten (TV-Box Plus ab 0.5.55)
http.createServer((req, res) => {
  if (req.url === "/taste" && req.method === "POST") {
    let b = ""; req.on("data", (c) => (b += c));
    return req.on("end", () => { try { tasten.push(JSON.parse(b).code); res.end('{"ok":true,"ms":5}'); } catch { res.statusCode = 400; res.end('{"ok":false,"error":"kein JSON"}'); } });
  }
  const a = E["bluetv_swisscom.main.bluetv"].attributes;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ active: true, title: a.media_title || "", playing: a.state === "PLAYING", film: !!a._film, kind: a._film ? "film" : "news", genre: a._film ? ["100.109"] : ["700.701"] }));
}).listen(TVBOX_PORT, () => console.log("Schein-TV-Box (/now, /taste) auf Port " + TVBOX_PORT));
