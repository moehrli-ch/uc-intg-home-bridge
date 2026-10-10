"use strict";
/**
 * 0.3.4: Eigener Neustart nach einem Selbst-Update.
 * Die Remote startet das Plugin nach dem Beenden NICHT neu (getestet 28./29.09.2026 mit exit 0 und exit 75).
 * Deshalb läuft das eigentliche Plugin ab 0.3.4 als Kindprozess: Der von der Remote gestartete Prozess (Startteil
 * driver.js → app.js) wird zur kleinen Überwachung und startet den Startteil nochmals als Kind (BLUETV_CHILD=1).
 *  - Kind endet mit Code 75 (= Update installiert) → sofort neu starten; der Startteil nimmt dann die neue Version.
 *  - Kind stürzt ab → nach 5 s neu starten; mehr als 5 Abstürze in 10 min → aufgeben (Remote meldet Fehler).
 *  - Remote stoppt das Plugin (SIGTERM) → an das Kind weitergeben und mit ihm beenden.
 */
const { fork } = require("child_process");

const RESTART_CODE = 75;

/** @returns true, wenn dieser Prozess die Überwachung übernimmt (dann darf app.js nicht weiterlaufen) */
function takeOver() {
  if (process.env.BLUETV_CHILD === "1" || process.env.BLUETV_NO_SUPERVISOR === "1") return false;
  const entry = require.main?.filename;
  if (!entry) return false;
  // 0.9.13: auch ins Plugin-Protokoll (applehome.log), damit Abstürze in der Diagnose-Datei stehen (Test-Labor 10.10.)
  const logFile = require("path").join(process.env.UC_CONFIG_HOME || process.env.HOME || __dirname, "applehome.log");
  const log = (...a) => {
    const line = [new Date().toISOString(), "[Überwachung]", ...a].join(" ");
    console.log(line);
    try { require("fs").appendFileSync(logFile, line + "\n"); } catch { /* Ordner fehlt – nur Konsole */ }
  };
  // Der Startteil hat diesen (Überwachungs-)Start als Versuch der Update-Version gezählt; das Kind zählt nochmals.
  // Einen Versuch zurückgeben, sonst gälte eine neue Version schon nach einem Absturz als „kaputt“.
  if (process.env.BLUETV_UPDATE_VERSION) {
    try {
      const updater = require("./updater");
      const dir = process.env.UC_CONFIG_HOME || process.env.HOME || __dirname;
      const s = updater.readState(dir);
      if (s && s.version === process.env.BLUETV_UPDATE_VERSION && s.state === "trying" && s.tries > 0) updater.writeState(dir, { ...s, tries: s.tries - 1 });
    } catch { /* nicht kritisch */ }
  }
  let child = null, stopping = false;
  const crashes = [];

  const start = () => {
    child = fork(entry, process.argv.slice(2), { env: { ...process.env, BLUETV_CHILD: "1" }, stdio: "inherit" });
    log("Plugin gestartet, pid", child.pid);
    child.on("exit", (code, signal) => {
      child = null;
      if (stopping) { process.exit(0); return; }
      if (code === RESTART_CODE) { log("Neustart angefordert (Update oder neue Einstellungen)"); start(); return; }
      const now = Date.now();
      crashes.push(now);
      while (crashes.length && now - crashes[0] > 600000) crashes.shift();
      if (crashes.length > 5) { log("Zu viele Abstürze → aufgeben"); process.exit(1); return; }
      log(`Plugin beendet (Code ${code}, Signal ${signal}) → Neustart in 5 s`);
      setTimeout(start, 5000);
    });
  };

  for (const sig of ["SIGTERM", "SIGINT", "SIGHUP"]) {
    process.on(sig, () => {
      stopping = true;
      if (child) child.kill(sig); else process.exit(0);
      setTimeout(() => process.exit(0), 5000).unref(); // spätestens nach 5 s beenden
    });
  }
  start();
  return true;
}

module.exports = { takeOver, RESTART_CODE };
