// stromsparen.js – gemeinsamer Stromspar-Baustein für alle eigenen Integrationen der Remote 3
// (Node, @unfoldedcircle/integration-api). Version 1.4 · 06.10.2026 · Doku: stromsparen/ANLEITUNG.md
// 1.4: Web-App-Frist 3× Abfrageabstand (kein Flackern alle 30 s), beim Dunkelwerden sofort fragen (Meldung TV-Box-Integration)
// 1.3: offene Web-App und eingehende Befehle gelten als „wach“ (Vorschlag Remote-Web-App)
// 1.2: Schlaf wurde doppelt gezählt (wach negativ) – behoben (Meldung TV-Box-Integration)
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
 * @param {string} [o.name]       Anzeigename des Plugins für den Bericht (z. B. "TV-Box-Integration")
 * @param {string} [o.version]    Version des Plugins für den Bericht
 * @param {string|false} [o.zuschauerUrl]  Web-App-Abfrage „schaut jemand zu?“, Standard http://127.0.0.1:9571/zuschauer.json,
 *                                false = aus. Wird nur gefragt, solange das Display der Remote aus ist.
 * @param {number} [o.zuschauerMs] Abfrage-Abstand, Standard 15000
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
  let buchungen = [];            // Buchungen seit dem letzten Minutentakt: { z, von, bis }
  function buche() {
    const jetzt = Date.now(), cpu = process.cpuUsage(cpuSeit);
    const topf = summe[zustand];
    topf.ms += jetzt - seit; topf.cpu_ms += (cpu.user + cpu.system) / 1000;
    buchungen.push({ z: zustand, von: seit, bis: jetzt });
    seit = jetzt; cpuSeit = process.cpuUsage();
  }
  const kopie = () => JSON.parse(JSON.stringify(summe));
  // 1.2: Schlaf-Lücke nur einmal zählen. Zuerst normal buchen, dann den Teil der Lücke, der in „wach“/„dunkel“
  // gelandet ist, nach „schlaf“ umbuchen. Was schon als „schlaf“ gebucht ist (enter_standby kam), bleibt, wie es ist.
  function minutentakt() {
    const jetzt = Date.now(), luecke = jetzt - tick - 60000;
    tick = jetzt;
    buche();
    if (luecke > 30000) {        // Prozess stand still → Remote hat geschlafen
      schlafLuecken++; schlafMs += luecke;
      const lueckeVon = jetzt - luecke;
      for (const b of buchungen) {
        if (b.z === "schlaf") continue;
        const teil = Math.min(b.bis, jetzt) - Math.max(b.von, lueckeVon);
        if (teil > 0) { summe[b.z].ms -= teil; summe.schlaf.ms += teil; }
      }
    }
    buchungen = [];
    minuten.push({ t: jetzt, s: kopie() });
    if (minuten.length > 61) minuten.shift();
  }
  const messTimer = setInterval(minutentakt, 60000);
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

  // ---------- Wer gilt als „schaut hin“? (1.3) ----------
  // Display der Remote an ODER Web-App offen und benutzt ODER Befehl in den letzten 60 s.
  let remoteDunkel = false;      // letzter gemeldeter Modus der Remote: IDLE/LOW_POWER
  let hinschauenBis = 0;         // bis wann Web-App/Befehl als „wach“ zählt
  let hinschauTimer = null;
  function bewerte(grund) {
    if (zustand === "schlaf") return;
    if (!remoteDunkel || Date.now() < hinschauenBis) setze("wach", grund);
    else setze("dunkel", grund);
  }
  function hinschauen(ms, grund) {
    hinschauenBis = Math.max(hinschauenBis, Date.now() + ms);
    clearTimeout(hinschauTimer);
    hinschauTimer = setTimeout(() => bewerte("niemand schaut mehr hin"), hinschauenBis - Date.now() + 50);
    if (zustand !== "schlaf") setze("wach", grund);
  }
  function modus(mode, wakeup) {
    if (mode === "NORMAL") { remoteDunkel = false; setze("wach", wakeup ? "aufgewacht" : "Display an"); }
    else if (DUNKEL.has(mode)) {
      remoteDunkel = true;
      // Beim Dunkelwerden zuerst die Web-App fragen – sonst stocken die Bilder bis zur nächsten Abfrage
      if (zuschauerUrl && zuschauerFehler < 3 && zustand === "wach") fragen().finally(() => bewerte(mode));
      else bewerte(mode);
    }
    else if (mode === "SUSPEND") setze("schlaf", "SUSPEND");
  }
  // Web-App fragen, ob jemand zuschaut – nur bei dunklem Display, nur 127.0.0.1. Antwortet sie nicht (nicht
  // installiert), nur noch alle 5 min versuchen.
  const zuschauerUrl = o.zuschauerUrl === undefined ? "http://127.0.0.1:9571/zuschauer.json" : o.zuschauerUrl;
  const zuschauerMs = o.zuschauerMs || 15000;
  // Frist = 3 Abfragen: Eine verpasste oder langsame Abfrage lässt den Zustand nicht kippen (1.3 flackerte alle 30 s)
  const ZUSCHAUER_FRIST = zuschauerMs * 3;
  let zuschauerFehler = 0, zuschauerRunde = 0;
  async function fragen() {
    try {
      const z = await (await fetch(zuschauerUrl, { signal: AbortSignal.timeout(3000) })).json();
      zuschauerFehler = 0;
      if (z.offen > 0 && z.app_vor_s != null && z.app_vor_s < 90) hinschauen(ZUSCHAUER_FRIST, "Web-App offen");
    } catch { zuschauerFehler++; }
  }
  const zuschauerTimer = zuschauerUrl ? setInterval(() => {
    if (!remoteDunkel || zustand === "schlaf") return;
    if (zuschauerFehler >= 3 && (++zuschauerRunde % 20) !== 0) return;
    fragen();
  }, zuschauerMs) : null;
  if (zuschauerTimer && zuschauerTimer.unref) zuschauerTimer.unref();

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
  o.api.on(o.uc.Events.ExitStandby, () => { remoteDunkel = false; setze("wach", "exit_standby"); });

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
        .then((r) => r.json()).then((p) => { if (DUNKEL.has(p.mode) && zustand === "wach") modus(p.mode); })
        .catch(() => { /* egal, dann ab nächstem Wechsel */ });
    });
    ws.on("message", (d) => {
      const s = d.toString();
      if (!s.includes('"power_mode_change"')) return;
      let m; try { m = JSON.parse(s); } catch { return; }
      const mode = m.msg_data && m.msg_data.mode;
      modus(mode, m.msg_data.wakeup);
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
      plugin: o.name || "", version: o.version || "", baustein: "1.4",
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
    /** Bei jedem eingehenden Befehl aufrufen: gilt 60 s als „wach“ (Bild sofort aktuell, auch bei dunklem Display) */
    befehl() { hinschauen(60000, "Befehl"); },
    /** nur für Tests */
    _minutentakt: minutentakt,
    _modus: modus,
    /** aktueller Zustand: "wach" | "dunkel" | "schlaf" */
    get zustand() { return zustand; },
    /** true, wenn Bilder/Takte gerade laufen dürfen */
    get aktiv() { return zustand === "wach" || stufe() === "aus"; },
    /** nach neuem Schlüssel oder geänderter Stufe aufrufen */
    neuStarten() { if (ws) { try { ws.close(); } catch { /* egal */ } } else verbinde(); if (stufe() === "aus") setze("wach", "Stufe aus"); },
    beenden() { beendet = true; clearInterval(messTimer); clearInterval(zuschauerTimer); clearTimeout(hinschauTimer); clearTimeout(neuTimer); clearInterval(puls); try { ws && ws.close(); } catch { /* egal */ } },
  };
}

module.exports = { stromsparen };
