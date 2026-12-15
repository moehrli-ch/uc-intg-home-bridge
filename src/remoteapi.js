"use strict";
/**
 * 0.2.3: Remote-Schnittstelle (Core-API) – Makros ausführen, Aktivitäten ein-/ausschalten, für Home-Schalter-Aktionen.
 * Läuft auf der Remote selbst → http://127.0.0.1. Braucht einen API-Schlüssel (Scope „configuration“); den erzeugt
 * createKey() einmal mit der PIN der Remote (PIN wird nicht gespeichert). Muster: plugin/src/usbfix.js von TV.
 */
const http = require("http");

const BASE = process.env.UC_CORE_URL || "http://127.0.0.1";

function request(method, path, { body, auth, cookie, ms = 6000, raw = false } = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(new URL(BASE + path), {
      method, timeout: ms,
      headers: { ...(auth ? { Authorization: auth } : {}), ...(cookie ? { Cookie: cookie } : {}), Accept: "application/json",
        ...(data ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } : {}) },
    }, (res) => {
      let t = ""; res.setEncoding("utf8");
      res.on("data", (c) => (t += c));
      res.on("end", () => {
        if (res.statusCode >= 300) { reject(new Error(`Remote-API ${res.statusCode}: ${t.slice(0, 120)}`)); return; }
        let j = t; try { j = t ? JSON.parse(t) : null; } catch { /* Text */ }
        resolve(raw ? { body: j, headers: res.headers } : j);
      });
    });
    req.on("timeout", () => req.destroy(new Error("Remote-API antwortet nicht")));
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

const KEY_NAME = "Home Bridge for Remote 3";
const OLD_KEY_NAMES = ["Apple Home Test"]; // 0.9.3: Name vor der Umbenennung – beim Verbinden mit entfernen

/**
 * Einmalig: mit der PIN einen API-Schlüssel erzeugen → gibt den Schlüssel zurück (PIN wird verworfen).
 * 0.2.5: wie die Remote-App (remote-app/webapp.js, auf der Remote erprobt): anmelden → alten gleichnamigen Schlüssel
 * löschen → neuen erzeugen → abmelden. So entsteht bei erneuter PIN-Eingabe kein zweiter Schlüssel.
 */
async function createKey(pin, log) {
  let login;
  try {
    login = await request("POST", "/api/pub/login", { body: { username: "web-configurator", password: pin }, raw: true });
  } catch (e) { throw new Error("Anmeldung fehlgeschlagen – PIN richtig? (" + e.message + ")"); }
  const cookie = String([].concat(login.headers["set-cookie"] || [])[0] || "").split(";")[0];
  try {
    // 0.9.14 (Tester-Meldung #1, Remote Two 2.11): Die Liste kommt seitenweise (Standard 10). Ein alter Schlüssel von
    // einer gelöschten Installation stand auf Seite 2, wurde nicht gelöscht → 422 ALREADY_EXISTS. Darum alle Seiten lesen.
    // eigener Name, alte Namen und Notfall-Namen „<Name> <Datum Zeit>“ (werden so beim nächsten Verbinden mit aufgeräumt)
    const mine = (n) => { const t = String(n || "").trim().toLowerCase(); return [KEY_NAME, ...OLD_KEY_NAMES].some((x) => t === x.toLowerCase() || /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(t.slice(x.length + 1)) && t.startsWith(x.toLowerCase() + " ")); };
    const cleanUp = async () => {
      let found = 0;
      for (let page = 1; page <= 20; page++) {
        const list = await request("GET", `/api/auth/api_keys?limit=100&page=${page}`, { cookie }).catch(() => []);
        const arr = Array.isArray(list) ? list : list?.items || list?.api_keys || [];
        for (const k of arr) {
          if (!mine(k.name)) continue;
          found++;
          await request("DELETE", `/api/auth/api_keys/${encodeURIComponent(k.key_id || k.id)}`, { cookie }).catch((e) => log?.(`Alter Zugangsschlüssel nicht gelöscht: ${e.message}`));
        }
        if (arr.length < 100) break;
      }
      return found;
    };
    const removed = await cleanUp();
    if (removed) log?.(`Alter Zugangsschlüssel „${KEY_NAME}“ auf der Remote ersetzt (${removed})`);
    const create = (name) => request("POST", "/api/auth/api_keys", { cookie, body: { name, scopes: ["configuration"] } });
    let r;
    try { r = await create(KEY_NAME); } catch (e) {
      if (!/ALREADY_EXISTS|Remote-API 422/.test(e.message)) throw e;
      // nochmals aufräumen; klappt das nicht, eindeutiger Name, damit die Einrichtung nie daran scheitert
      await cleanUp();
      try { r = await create(KEY_NAME); } catch (e2) {
        if (!/ALREADY_EXISTS|Remote-API 422/.test(e2.message)) throw e2;
        const alt = `${KEY_NAME} ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;
        log?.(`Zugangsschlüssel „${KEY_NAME}“ lässt sich nicht ersetzen – neuer Name „${alt}“`);
        r = await create(alt);
      }
    }
    if (!r?.api_key) throw new Error("Remote hat keinen Schlüssel geliefert");
    return r.api_key;
  } finally {
    await request("POST", "/api/pub/logout", { cookie }).catch(() => {});
  }
}

/**
 * 0.9.4: Name in der gewünschten Sprache. Die Remote liefert z. B. { de_DE: "Fernsehen", en: "Watch TV" } (Test-Labor 04.10.):
 * zuerst genau die Sprache, dann jede Variante davon (de_DE, de_CH), dann Englisch, dann irgendein Name; ohne Namen "".
 */
function nameOf(n, lang = "de") {
  if (typeof n === "string") return n.trim();
  const o = n || {}, keys = Object.keys(o).filter((k) => typeof o[k] === "string" && o[k].trim());
  const pick = (l) => keys.find((k) => k === l) || keys.find((k) => k.split(/[_-]/)[0] === l);
  const k = pick(lang) || pick("en") || keys[0];
  return k ? o[k].trim() : "";
}

/** Makros und Aktivitäten der Remote: [{id, name, type: "macro"|"activity"}] */
async function targets(key, lang = "de") {
  const auth = "Bearer " + key;
  const [macros, acts] = await Promise.all([
    request("GET", "/api/macros?limit=100", { auth }).catch(() => []),
    request("GET", "/api/activities?limit=100", { auth }),
  ]);
  const list = [];
  for (const m of macros || []) list.push({ id: m.entity_id || m.id, name: nameOf(m.name, lang) || m.entity_id, type: "macro" });
  for (const a of acts || []) list.push({ id: a.entity_id || a.id, name: nameOf(a.name, lang) || a.entity_id, type: "activity" });
  return list.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, "de"));
}

/** 0.2.6: Zustand aller Aktivitäten { entity_id: true (an) | false } – attributes.state "ON"/"OFF" (wie Remote-App) */
async function activityStates(key) {
  const acts = await request("GET", "/api/activities?limit=100", { auth: "Bearer " + key, ms: 2500 });
  const out = {};
  for (const a of acts || []) out[a.entity_id || a.id] = a.attributes?.state === "ON";
  return out;
}

/** 0.3.0: eine Entity (für den Startzustand der Live-Verbindung) */
function entity(key, id) {
  return request("GET", `/api/entities/${encodeURIComponent(id)}`, { auth: "Bearer " + key, ms: 3000 });
}

/**
 * 0.3.0: Alle Funktionen der Remote, die Apple Home bekommen kann (für alle Nutzer, nicht nur TV):
 * Schalter (an/aus mit Zustand), Knöpfe, Aktivitäten (an/aus mit Zustand), Makros und TV-Guide von Anzeigen mit Guide.
 * Eigene Entities nicht (0.9.12: auch remote_home_bridge – sonst bot sich die Bridge ihre eigenen Schalter an). Dazu die TV-Anzeigen (Player) und ob TV installiert ist.
 * → { functions: [{ id, kind: "switch"|"button"|"activity"|"macro"|"cmd", entity, cmd?, name, intg, group }],
 *     players: [{ id, name }], tv: bool }
 */
async function remoteFunctions(key, lang = "de", tvPrefix = "") {
  const auth = "Bearer " + key;
  const ents = [];
  for (let page = 1; page <= 10; page++) { // die Remote liefert höchstens 100 pro Seite
    const list = await request("GET", `/api/entities?limit=100&page=${page}`, { auth });
    ents.push(...(list || []));
    if (!list || list.length < 100) break;
  }
  const intgNames = {};
  try { for (const i of await request("GET", "/api/intg/instances?limit=100", { auth })) intgNames[i.integration_id] = nameOf(i.name, lang); } catch { /* nur ohne Gruppennamen */ }
  const out = [], players = [];
  let tv = false;
  for (const e of ents) {
    const intg = e.integration_id || String(e.entity_id).split(".").slice(0, 2).join(".");
    if (/^(applehome_test|applehome_bridge|remote_home_bridge)\b/.test(intg)) continue;
    // 0.9.34: welche Integration die TV-Anzeige liefert, sagt die Einstellung „TV-Anzeige" (tvEntity).
    // Leer = keine, dann bleiben die TV-Funktionen aus. Vorher stand hier eine feste Kennung.
    const isTv = !!tvPrefix && intg.startsWith(tvPrefix);
    if (isTv) tv = true;
    const name = typeof e.name === "string" ? { de: e.name, en: e.name } : e.name || {};
    const group = e.entity_type === "activity" ? "activity" : e.entity_type === "macro" ? "macro" : intgNames[intg] || intg;
    const base = { entity: e.entity_id, name, intg, group };
    if (e.entity_type === "switch") out.push({ id: e.entity_id, kind: "switch", ...base });
    else if (e.entity_type === "button") out.push({ id: e.entity_id, kind: "button", ...base });
    else if (e.entity_type === "activity") out.push({ id: e.entity_id, kind: "activity", ...base });
    else if (e.entity_type === "macro") out.push({ id: e.entity_id, kind: "macro", ...base });
    else if (e.entity_type === "media_player") {
      players.push({ id: e.entity_id, name: nameOf(name, lang) }); // alle Player zur Auswahl
      if ((e.features || []).includes("guide")) {
        const n = nameOf(name, lang);
        out.push({ id: e.entity_id + "#guide", kind: "cmd", cmd: "media_player.guide", ...base, name: { de: `TV-Guide (${n})`, en: `TV guide (${n})` } });
      }
    }
  }
  return { functions: out, players, tv };
}

/** 0.9.3: Spracheinstellung der Remote ({ language_code: "de_DE", … }) */
function localization(key) {
  return request("GET", "/api/cfg/localization", { auth: "Bearer " + key, ms: 3000 });
}

/**
 * 0.9.12: Modell und Firmware der Remote für die Diagnose. Nur ausgewählte Felder – keine Seriennummer, kein Gerätename,
 * keine Adressen. /api/pub/version geht ohne Schlüssel, /api/system nur mit.
 */
async function remoteInfo(key) {
  const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o && o[k] != null && typeof o[k] !== "object").map((k) => [k, o[k]]));
  const out = {};
  try { Object.assign(out, pick(await request("GET", "/api/pub/version", { ms: 2500 }), ["model", "os", "core", "api", "ui"])); } catch { /* egal */ }
  if (key) try { Object.assign(out, pick(await request("GET", "/api/system", { auth: "Bearer " + key, ms: 2500 }), ["model_name", "model_number", "hw_revision"])); } catch { /* egal */ }
  return out;
}

/** 0.9.19: Integration (Instanz) auf der Remote umbenennen, z. B. „Home Bridge for Remote Two“ */
function renameInstance(key, instanceId, name) {
  return request("PATCH", `/api/intg/instances/${encodeURIComponent(instanceId)}`, { auth: "Bearer " + key, body: { name } });
}

/** Befehl an eine Entity der Remote, z. B. macro.run, activity.on, activity.off */
function command(key, entityId, cmdId, params) {
  return request("PUT", `/api/entities/${encodeURIComponent(entityId)}/command`, { auth: "Bearer " + key, body: { cmd_id: cmdId, ...(params ? { params } : {}) } });
}

module.exports = { renameInstance, createKey, targets, activityStates, entity, remoteFunctions, localization, remoteInfo, command, nameOf };
