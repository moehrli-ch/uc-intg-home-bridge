"use strict";
/**
 * Update-Weg über eine Umbenennung hinweg (Fund Test-Labor 15.12.2026).
 *
 * Die ALTE Fassung startet beim Update den neuen Stand und reicht ihre eigene Umgebungsvariable weiter.
 * Heisst sie dort anders, bestätigt sich der neue Stand nie: der alte Startteil zählt die Versuche hoch und
 * wirft das laufende Update nach zwei Versuchen weg. Dieser Test fährt genau das mit der echten app.js.
 *
 * Gemessen wird die Zustandsdatei <konfig>/updates/current.json: "trying" muss zu "ok" werden.
 * Die Wartezeit bis zur Bestätigung ist über HB_MARK_GOOD_MS verkürzt (im Betrieb 120 s).
 */
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const WURZEL = path.join(__dirname, "..");
let fehler = 0;
const check = (ok, text) => { console.log(`  ${ok ? "✅" : "❌"} ${text}`); if (!ok) fehler++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function lauf(name, zusatzEnv) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "home-bridge-updateweg-"));
  fs.mkdirSync(path.join(dir, "updates"), { recursive: true });
  fs.writeFileSync(path.join(dir, "updates", "current.json"),
    JSON.stringify({ version: "0.9.34", dir: WURZEL, state: "trying", tries: 1 }, null, 2));
  const p = spawn(process.execPath, [path.join(WURZEL, "app.js")], {
    cwd: WURZEL, stdio: "ignore", detached: true,
    env: { ...process.env, UC_CONFIG_HOME: dir, HB_NO_SUPERVISOR: "1", HB_MARK_GOOD_MS: "800",
      HB_WEB_PORT: "19571", HB_HAP_PORT: "51846", HB_UPDATE_FIRST_MS: "600000", ...zusatzEnv },
  });
  let s = null;
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    try { s = JSON.parse(fs.readFileSync(path.join(dir, "updates", "current.json"), "utf8")); } catch { /* noch nicht */ }
    if (s && s.state === "ok") break;
  }
  try { process.kill(-p.pid, "SIGTERM"); } catch { /* schon weg */ }
  await sleep(300);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`  (${name}: Zustand ${s && s.state}, Versuche ${s && s.tries})`);
  return s;
}

(async () => {
  // 1. der Fall aus dem Bericht: die alte Fassung setzt ihren eigenen Variablennamen
  const alt = await lauf("alter Variablenname", { XYZ_UPDATE_VERSION: "0.9.34" });
  check(alt && alt.state === "ok" && alt.tries === 0, "Update aus einer Fassung mit anderem Variablennamen wird bestätigt");
  // 2. Kontrolle: eigener Name
  const neu = await lauf("eigener Variablenname", { HB_UPDATE_VERSION: "0.9.34" });
  check(neu && neu.state === "ok" && neu.tries === 0, "Kontrolle: mit dem eigenen Namen ebenso");
  // 3. Gegenprobe: ohne jede Variable darf NICHTS bestätigt werden
  const ohne = await lauf("ohne Variable", {});
  check(ohne && ohne.state === "trying" && ohne.tries === 1, "ohne Variable bleibt der Zustand unbestätigt (trying)");

  console.log(fehler ? `❌ Update-Weg: ${fehler} Fehler` : "✅ Update-Weg bestanden");
  process.exit(fehler ? 1 : 0);
})();
