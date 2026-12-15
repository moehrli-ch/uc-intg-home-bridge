"use strict";
/**
 * 0.3.0: Live-Verbindung zur Remote (WebSocket ws://127.0.0.1/ws, wie die Remote-App, auf der Remote erprobt):
 * subscribe_events → entity_change. Hält den letzten Zustand (attributes) beobachteter Entities.
 * 0.9.8 (Akku): nicht mehr Kanal „all“ (≈ 350 Meldungen / 6,8 MB pro Minute, v. a. Bilder fremder Anzeigen), sondern nur
 * entity_activity + entity_switch (≈ 60 Meldungen / 17 KB) und entity_media_player nur, wenn ein Player beobachtet wird
 * (TV-Box-Integration). Fremde Meldungen werden am Anfang erkannt und verworfen, bevor das ganze JSON gelesen wird.
 * Ersetzt das Abfragen alle 3 s (Akku). Die Remote trennt nach 60 s ohne Lebenszeichen → alle 20 s ein Ping.
 * Ereignis: on("change", (entityId, attrs, changedAttrs)).
 */
const { EventEmitter } = require("events");
const WebSocket = require("ws");
const remote = require("./remoteapi");

class Live extends EventEmitter {
  constructor({ getKey, log, channels }) {
    super();
    this.channels = channels || (() => ["entity_activity", "entity_switch"]);
    this.getKey = getKey;
    this.log = log;
    this.ws = null;
    this.state = new Map(); // entity_id → attributes
    this.watch = new Set();
    this.connected = false;
    this.retry = 5000;
    this.stopped = false;
  }

  /** Entities, deren Zustand gemerkt und gemeldet wird (Startzustand per REST) */
  async watchIds(ids) {
    for (const id of ids) this.watch.add(id);
    const key = this.getKey();
    if (!key) return;
    for (const id of ids) {
      try { const e = await remote.entity(key, id); if (e) this.#apply(id, e.attributes || {}, true); }
      catch (e) { this.log(`Live: ${id} nicht lesbar: ${e.message}`); }
    }
  }

  get(id) { return this.state.get(id) || null; }

  start() {
    if (this.ws || this.stopped || !this.getKey()) return;
    const base = (process.env.UC_CORE_URL || "http://127.0.0.1").replace(/^http/, "ws");
    const ws = new WebSocket(base + "/ws", { headers: { Authorization: "Bearer " + this.getKey() } });
    this.ws = ws;
    let ping = null;
    ws.on("open", () => {
      this.connected = true; this.retry = 5000;
      this.log("Live-Verbindung zur Remote steht");
      ws.send(JSON.stringify({ kind: "req", id: 1, msg: "subscribe_events", msg_data: { channels: this.channels() } }));
      ping = setInterval(() => { try { ws.ping(); } catch { /* egal */ } }, 20000);
      // nach (Wieder-)Verbinden Zustände auffrischen – während der Trennung kann sich etwas geändert haben
      this.watchIds([...this.watch]).catch(() => {});
      this.emit("connected");
    });
    ws.on("message", (d) => {
      this.emit("message"); // 0.9.7: für die Selbstmessung (Stromsparen)
      // 0.9.8: entity_id steht vorne – fremde Entities (z. B. Bilder anderer Anzeigen) verwerfen, ohne alles zu lesen
      const head = /"entity_id"\s*:\s*"([^"]+)"/.exec(Buffer.isBuffer(d) ? d.subarray(0, 400).toString() : String(d).slice(0, 400));
      if (head && !this.watch.has(head[1])) return;
      let m; try { m = JSON.parse(d); } catch { return; }
      if (m.kind !== "event" || m.msg !== "entity_change") return;
      const id = m.msg_data?.entity_id;
      if (!id || !this.watch.has(id)) return;
      this.#apply(id, m.msg_data?.new_state?.attributes || {}, false);
    });
    ws.on("close", (code) => {
      clearInterval(ping);
      const was = this.connected;
      this.ws = null; this.connected = false;
      if (was) this.log(`Live-Verbindung getrennt (Code ${code}) – neuer Versuch in ${this.retry / 1000} s`);
      if (!this.stopped) setTimeout(() => this.start(), this.retry).unref();
      this.retry = Math.min(this.retry * 2, 60000);
    });
    ws.on("error", (e) => { if (this.retry <= 5000) this.log("Live-Verbindung:", e.message); });
  }

  stop() { this.stopped = true; try { this.ws?.close(); } catch { /* egal */ } }

  #apply(id, attrs, full) {
    const before = this.state.get(id) || {};
    const now = full ? { ...attrs } : { ...before, ...attrs };
    this.state.set(id, now);
    this.emit("change", id, now, attrs, before);
  }
}

module.exports = { Live };
