"use strict";
/**
 * 0.3.4: Eigener Neustart nach einem Selbst-Update.
 * Die Remote startet das Plugin nach dem Beenden NICHT neu (getestet 28./29.09.2026 mit exit 0 und exit 75).
 * Deshalb läuft das eigentliche Plugin ab 0.3.4 als Kindprozess: Der von der Remote gestartete Prozess (Startteil
 * driver.js → app.js) wird zur kleinen Überwachung und startet den Startteil nochmals als Kind (HB_CHILD=1).
 *  - Kind endet mit Code 75 (= Update installiert) → sofort neu starten; der Startteil nimmt dann die neue Version.
 *  - Kind stürzt ab → Neustart mit ansteigender Wartezeit (0,5/1/2/5/10 s); mehr als 5 Abstürze in 10 min → Pause,
 *    danach ein später Wiederanlauf (10 min, HB_WIEDERANLAUF_MS zum Messen). Früher war an dieser Stelle Schluss.
 *  - Remote stoppt das Plugin (SIGTERM) → an das Kind weitergeben und mit ihm beenden.
 */
const { fork } = require("child_process");
const { umgebung } = require("./altkonfig");

const RESTART_CODE = 75;

/** @returns true, wenn dieser Prozess die Überwachung übernimmt (dann darf app.js nicht weiterlaufen) */
function takeOver() {
  if (umgebung("HB_CHILD") === "1" || umgebung("HB_NO_SUPERVISOR") === "1") return false;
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
  const updVersion = umgebung("HB_UPDATE_VERSION");
  if (updVersion) {
    try {
      const updater = require("./updater");
      const dir = process.env.UC_CONFIG_HOME || process.env.HOME || __dirname;
      const s = updater.readState(dir);
      if (s && s.version === updVersion && s.state === "trying" && s.tries > 0) updater.writeState(dir, { ...s, tries: s.tries - 1 });
    } catch { /* nicht kritisch */ }
  }
  let child = null, stopping = false;
  const crashes = [];

  const start = () => {
    child = fork(entry, process.argv.slice(2), { env: { ...process.env, HB_CHILD: "1" }, stdio: "inherit" });
    log("Plugin gestartet, pid", child.pid);
    child.on("exit", (code, signal) => {
      child = null;
      if (stopping) { process.exit(0); return; }
      if (code === RESTART_CODE) { log("Neustart angefordert (Update oder neue Einstellungen)"); start(); return; }
      const now = Date.now();
      crashes.push(now);
      while (crashes.length && now - crashes[0] > 600000) crashes.shift();
      // 0.9.31: Ansteigende Wartezeit statt fester 5 s (gemessen 19.11.). Der Einzelfall kostet so 0,5 s statt 5 s –
      // beim Absturz vom 11.11. war Apple Home dadurch ~3 s statt ~7,6 s weg. Fester kurzer Abstand wäre gefährlich:
      // Sechs Abstürze passten dann in gut drei Sekunden, eine Netzunordnung beim Aufwachen würde also das ganze
      // Budget verbrennen. So brauchen sechs Abstürze mindestens 18,5 s (gemessen 19,8 s).
      const WARTEN = [500, 1000, 2000, 5000, 10000];
      if (crashes.length > 5) {
        // Früher: process.exit(1) – das war endgültig, niemand versuchte es je wieder. Jetzt: Pause und später erneut.
        const spaet = Number(process.env.HB_WIEDERANLAUF_MS) || 600000;
        log(`Zu viele Abstürze (${crashes.length} in 10 min) → Pause, nächster Versuch in ${Math.round(spaet / 1000)} s`);
        crashes.length = 0;
        setTimeout(start, spaet); // genau EIN Zeitgeber – zwei wären zwei Kinder (beim Messen am 19.11. gefunden)
        return;
      }
      const w = WARTEN[Math.min(crashes.length - 1, WARTEN.length - 1)];
      log(`Plugin beendet (Code ${code}, Signal ${signal}) → Neustart in ${w / 1000} s (Absturz ${crashes.length} in 10 min)`);
      setTimeout(start, w);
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
