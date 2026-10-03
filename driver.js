"use strict";
/**
 * Fester Startteil (Loader) – von Blue TV übernommen (Apple Home Test ab 0.2.0), wird bei Selbst-Updates NIE ersetzt.
 *
 * Gibt es in UC_CONFIG_HOME/updates/ eine neuere, installierte Version (current.json), wird deren bin/app.js gestartet,
 * sonst die mitgelieferte ./app.js.
 * Rückfall: Die neue Version gilt erst als bewährt, wenn sie 2 min läuft (app.js → updater.markGood). Stürzt sie
 * vorher zweimal ab (oder schon beim Laden), wird sie als „bad“ markiert und die mitgelieferte Version gestartet.
 * Absichtlich ohne Abhängigkeiten (nur Node-Bordmittel).
 */
const fs = require("fs");
const path = require("path");

const configDir = process.env.UC_CONFIG_HOME || process.env.HOME || __dirname;
const stateFile = path.join(configDir, "updates", "current.json");
const bundled = JSON.parse(fs.readFileSync(path.join(__dirname, "driver.json"), "utf8")).version;
const log = (...a) => console.log(new Date().toISOString(), "[Loader]", ...a);

function newer(a, b) {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
function save(s) { try { fs.writeFileSync(stateFile, JSON.stringify(s, null, 2)); } catch (e) { log("Status nicht speicherbar:", e.message); } }

let s = null;
try { s = JSON.parse(fs.readFileSync(stateFile, "utf8")); } catch { /* kein Update installiert */ }

let started = false;
if (s && s.state !== "bad" && s.dir && newer(s.version, bundled) && fs.existsSync(path.join(s.dir, "bin", "app.js"))) {
  if (s.state !== "ok" && (s.tries || 0) >= 2) {
    log(`Update ${s.version} ist zweimal nicht richtig gestartet → zurück auf mitgelieferte ${bundled}`);
    save({ ...s, state: "bad", badAt: new Date().toISOString() });
  } else {
    if (s.state !== "ok") save({ ...s, state: "trying", tries: (s.tries || 0) + 1 });
    try {
      log(`starte Update-Version ${s.version} (mitgeliefert: ${bundled})`);
      process.env.BLUETV_UPDATE_VERSION = s.version;
      require(path.join(s.dir, "bin", "app.js"));
      started = true;
    } catch (e) {
      log(`Update ${s.version} startet nicht (${e.message}) → mitgelieferte ${bundled}`);
      save({ ...s, state: "bad", error: e.message, badAt: new Date().toISOString() });
      delete process.env.BLUETV_UPDATE_VERSION;
    }
  }
}
if (!started) require("./app.js");
