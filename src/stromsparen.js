// stromsparen.js – gemeinsamer Stromspar-Baustein für alle eigenen Integrationen der Remote 3
// (Node, @unfoldedcircle/integration-api). Version 1.1 · 06.10.2026 · Doku: stromsparen/ANLEITUNG.md
// 1.1: Selbstmessung (Rechenzeit, Speicher, Zähler pro Zustand) + Bericht unter /energie.json für die Web-App
//
// Kennt drei Zustände und ruft dafür die Funktionen des Plugins auf:
//   „wach“    Display an (Modus NORMAL)           → alles normal
//   „dunkel“  Display aus (IDLE / LOW_POWER)       → Bilder, Sekundentakte, Vorladen anhalten; Verbindungen bleiben
//   „schlaf“  Tiefschlaf (enter_standby / SUSPEND) → zusätzlich alle Verbindungen trennen (wie die offiziellen Integrationen)
//
// Quellen:
//   1. Ereignisse enter_standby / exit_standby der Integrations-API (immer, ohne Schlüssel)
//   2. Live-Meldung „power_mode_change“ der Remote über ws://127.0.0.1/ws (nur mit API-Schlüssel) → erkennt „dunkel“
//      Ohne Schlüssel gibt es nur „wach“ und „schlaf“.
//
// Stufen (Einstellung im Plugin): "aus" = nichts tun · "normal" = dunkel + schlaf (Standard) · "stark" = wie normal,
// aber schon bei „dunkel“ die Verbindungen trennen.

"use strict";

const WS_PFAD = "/ws";
// Kanal „battery_status“ liefert auch power_mode_change – getestet 02.10.2026: 4 Meldungen in 3 min
// („all“ hätte 536 geliefert, v. a. Bild-Updates anderer Integrationen → nie „all“ verwenden)
const WS_KANAELE = ["battery_status"];
const PULS_MS = 20000;      // Remote trennt nach 60 s ohne Lebenszeichen
const DUNKEL = new Set(["IDLE", "LOW_POWER"]);

/**
 * @param {object} o
 * @param {object} o.api          IntegrationAPI-Objekt des Plugins
 * @param {object} o.uc           require("@unfoldedcircle/integration-api")
 * @param {() => string} [o.stufe]      liefert "aus" | "normal" | "stark" (Standard "normal")
 * @param {() => string} [o.schluessel] liefert API-Schlüssel der Remote oder "" (dann ohne „dunkel“)
 * @param {string} [o.remote]     Adresse der Remote, Standard 127.0.0.1 (Plugin läuft auf der Remote)
 * @param {(t:string)=>void} [o.log]
 * @param {(von:string)=>void} [o.wach]     Display wieder an: Bilder/Takte fortsetzen (von = vorheriger Zustand)
 * @param {()=>void} [o.dunkel]             Display aus: Bilder/Takte anhalten
 * @param {()=>void} [o.trennen]            Verbindungen zu Geräten/Diensten schliessen
 * @param {()=>void} [o.verbinden]          Verbindungen wieder aufbauen + Stand neu holen
 * @param {string} [o.name]       Anzeigename des Plugins für den Bericht (z. B. "TV-Box Plus")
 * @param {string} [o.version]    Version des Plugins für den Bericht
 */
function stromsparen(o) {
  const log = o.log || (() => {});
  const stufe = () => (o.stufe ? o.stufe() : "normal") || "normal";
  const remote = o.remote || "127.0.0.1";
  let zustand = "wach";
  let getrennt = false;
  let ws = null, puls = null, neuTimer = null, beendet = false, wartezeit = 5000;

  // ---------- Selbstmessung (1.1) ----------
  // Pro Zustand: Zeit, eigene Rechenzeit (process.cpuUsage) und Zähler (Bilder, Abfragen …, vom Plugin gemeldet).
  // Schlaf der Remote erkennt die Messung an Zeitsprüngen: im Tiefschlaf steht der Prozess still.
  const neueTopf = () => ({ ms: 0, cpu_ms: 0, zaehler: {} });
  const summe = { wach: neueTopf(), dunkel: neueTopf(), schlaf: neueTopf() };
  const start = Date.now();
  let seit = Date.now(), cpuSeit = process.cpuUsage(), tick = Date.now(), schlafLuecken = 0, schlafMs = 0;
  const minuten = [];            // Schnappschüsse der Summen, 1 pro Minute, max. 61 → „letzte Stunde“
  function buche() {
    const jetzt = Date.now(), cpu = process.cpuUsage(cpuSeit);
    const topf = summe[zustand];
    topf.ms += jetzt - seit; topf.cpu_ms += (cpu.user + cpu.system) / 1000;
    seit = jetzt; cpuSeit = process.cpuUsage();
  }
  const kopie = () => JSON.parse(JSON.stringify(summe));
  const messTimer = setInterval(() => {
    const jetzt = Date.now(), luecke = jetzt - tick - 60000;
    tick = jetzt;
    if (luecke > 30000) {        // Prozess stand still → Remote hat geschlafen
      schlafLuecken++; schlafMs += luecke;
      summe.schlaf.ms += luecke; seit += luecke;   // Schlafzeit nicht dem aktuellen Zustand anrechnen
    }
    buche();
    minuten.push({ t: jetzt, s: kopie() });
    if (minuten.length > 61) minuten.shift();
  }, 60000);
  if (messTimer.unref) messTimer.unref();
  function auswerten(jetztS, vorherS) {
    const aus = {};
    for (const z of Object.keys(jetztS)) {
      const a = jetztS[z], b = vorherS ? vorherS[z] : neueTopf();
      const ms = a.ms - b.ms, min = ms / 60000;
      const zaehler = {};
      for (const k of Object.keys(a.zaehler)) zaehler[k] = +(((a.zaehler[k] - (b.zaehler[k] || 0)) / Math.max(min, 1)).toFixed(1));
      aus[z] = { minuten: +min.toFixed(1), cpu_prozent: ms > 0 ? +((a.cpu_ms - b.cpu_ms) / ms * 100).toFixed(2) : 0, pro_minute: zaehler };
    }
    return aus;
  }

  function setze(neu, grund) {
    if (stufe() === "aus" && neu !== "wach") return;
    if (neu === zustand) return;
    const alt = zustand;
    buche();
    zustand = neu;
    log(`Stromsparen: ${alt} → ${neu} (${grund})`);
    try {
      if (neu === "wach") {
        if (getrennt) { getrennt = false; o.verbinden && o.verbinden(); }
        o.wach && o.wach(alt);
      } else {
        if (alt === "wach") o.dunkel && o.dunkel();
        if ((neu === "schlaf" || stufe() === "stark") && !getrennt) { getrennt = true; o.trennen && o.trennen(); }
      }
    } catch (e) { log(`Stromsparen: Fehler im Plugin-Teil: ${e.message}`); }
  }

  // 1. Ereignisse der Integrations-API (Tiefschlaf)
  o.api.on(o.uc.Events.EnterStandby, () => setze("schlaf", "enter_standby"));
  o.api.on(o.uc.Events.ExitStandby, () => setze("wach", "exit_standby"));

  // 2. Live-Meldungen der Remote (Display an/aus) – nur mit Schlüssel
  function verbinde() {
    clearTimeout(neuTimer);
    const key = o.schluessel ? o.schluessel() : "";
    if (beendet || !key || ws) return;
    let WebSocket;
    try { WebSocket = require("ws"); } catch { log("Stromsparen: Paket „ws“ fehlt – nur Tiefschlaf-Erkennung"); return; }
    ws = new WebSocket(`ws://${remote}${WS_PFAD}`, { headers: { Authorization: `Bearer ${key}` } });
    ws.on("open", () => {
      wartezeit = 5000;
      ws.send(JSON.stringify({ kind: "req", id: 1, msg: "subscribe_events", msg_data: { channels: WS_KANAELE } }));
      puls = setInterval(() => { try { ws.ping(); } catch { /* egal */ } }, PULS_MS);
      log("Stromsparen: Live-Meldungen der Remote verbunden");
      // Startzustand einmal holen (sonst erst beim nächsten Wechsel bekannt)
      fetch(`http://${remote}/api/system/power`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(5000) })
        .then((r) => r.json()).then((p) => { if (DUNKEL.has(p.mode) && zustand === "wach") setze("dunkel", `Start ${p.mode}`); })
        .catch(() => { /* egal, dann ab nächstem Wechsel */ });
    });
    ws.on("message", (d) => {
      const s = d.toString();
      if (!s.includes('"power_mode_change"')) return;
      let m; try { m = JSON.parse(s); } catch { return; }
      const mode = m.msg_data && m.msg_data.mode;
      if (mode === "NORMAL") setze("wach", m.msg_data.wakeup ? "aufgewacht" : "Display an");
      else if (DUNKEL.has(mode)) { if (zustand !== "schlaf") setze("dunkel", mode); }
      else if (mode === "SUSPEND") setze("schlaf", "SUSPEND");
    });
    const weg = () => {
      clearInterval(puls); puls = null; ws = null;
      if (beendet) return;
      neuTimer = setTimeout(verbinde, wartezeit);
      wartezeit = Math.min(wartezeit * 2, 300000);
    };
    ws.on("close", weg);
    ws.on("error", () => { try { ws && ws.terminate(); } catch { /* egal */ } });
  }

  // Beim Verbinden des Remote-Kerns starten (Plugin-Neustart, Remote-Neustart)
  o.api.on(o.uc.Events.Connect, verbinde);
  setTimeout(verbinde, 3000);

  /** Bericht für Diagnose und Web-App (keine persönlichen Daten) */
  function bericht() {
    buche();
    const jetztS = kopie();
    const vorStunde = minuten.length ? minuten[0].s : null;
    return {
      plugin: o.name || "", version: o.version || "", baustein: "1.1",
      stufe: stufe(), zustand, live_meldungen: !!ws, getrennt,
      laufzeit_min: Math.round((Date.now() - start) / 60000),
      speicher_mb: +(process.memoryUsage().rss / 1048576).toFixed(1),
      schlaf_erkannt: { anzahl: schlafLuecken, minuten: Math.round(schlafMs / 60000) },
      seit_start: auswerten(jetztS, null),
      letzte_stunde: vorStunde ? auswerten(jetztS, vorStunde) : null,
    };
  }

  return {
    /** Zähler erhöhen, z. B. strom.zaehle("bilder") nach jedem gesendeten Bild, strom.zaehle("abfragen") */
    zaehle(name, n = 1) { const z = summe[zustand].zaehler; z[name] = (z[name] || 0) + n; },
    /** Bericht als Objekt (für die eigene Diagnose-Seite) */
    bericht,
    /** In den eigenen HTTP-Server einhängen: if (strom.http(req, res)) return;  → beantwortet GET /energie.json */
    http(req, res) {
      if (req.method !== "GET" || !String(req.url || "").startsWith("/energie.json")) return false;
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" });
      res.end(JSON.stringify(bericht()));
      return true;
    },
    /** aktueller Zustand: "wach" | "dunkel" | "schlaf" */
    get zustand() { return zustand; },
    /** true, wenn Bilder/Takte gerade laufen dürfen */
    get aktiv() { return zustand === "wach" || stufe() === "aus"; },
    /** nach neuem Schlüssel oder geänderter Stufe aufrufen */
    neuStarten() { if (ws) { try { ws.close(); } catch { /* egal */ } } else verbinde(); if (stufe() === "aus") setze("wach", "Stufe aus"); },
    beenden() { beendet = true; clearInterval(messTimer); clearTimeout(neuTimer); clearInterval(puls); try { ws && ws.close(); } catch { /* egal */ } },
  };
}

module.exports = { stromsparen };
