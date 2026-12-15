"use strict";
// `npm test`: Namenstests, Überwachung, dann Gesamttest mit Schein-Remote – ohne echte Remote, ohne iPhone, ohne Netz nach aussen.
// Startet test/schein-remote.js (8799, /now auf 9556) und das Plugin (driver.js, 9560/9561, HomeKit 51826) mit einem
// leeren Konfig-Ordner, lässt test/gesamttest.js wie ein neuer Nutzer durchlaufen und räumt danach alles weg.
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");

const ROOT = path.join(__dirname, "..");
// Test-Ports (nicht die echten), alle an Kind-Prozesse und den Gesamttest weitergegeben
Object.assign(process.env, { HB_WEB_PORT: "19561", HB_HAP_PORT: "51836", UC_INTEGRATION_HTTP_PORT: "19560", MOCK_PORT: "18799", TVBOX_PORT: "19556", HB_UPDATE_FIRST_MS: "600000", // keine Update-Abfrage bei GitHub im Test
  ...Object.fromEntries(["HB_WEB_PORT", "HB_HAP_PORT", "UC_INTEGRATION_HTTP_PORT", "MOCK_PORT", "TVBOX_PORT"].filter((k) => process.env[k]).map((k) => [k, process.env[k]])) });
const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT}`, WEB = `http://127.0.0.1:${process.env.HB_WEB_PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const up = (url) => new Promise((ok) => http.get(url, { timeout: 1000 }, (r) => { r.resume(); ok(r.statusCode < 500); }).on("error", () => ok(false)).on("timeout", function () { this.destroy(); ok(false); }));
const kids = [];
function start(args, env, logFile) {
  const out = fs.openSync(logFile, "w");
  const p = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ["ignore", out, out], detached: true });
  kids.push(p);
  return p;
}
function stopAll() { for (const p of kids) { try { process.kill(-p.pid, "SIGTERM"); } catch { /* schon weg */ } } }
process.on("exit", stopAll);
process.on("SIGINT", () => process.exit(130));

(async () => {
  const unit = spawnSync(process.execPath, [path.join(__dirname, "namen.test.js")], { stdio: "inherit" });
  if (unit.status !== 0) process.exit(unit.status || 1);
  const alt = spawnSync(process.execPath, [path.join(__dirname, "altkonfig.test.js")], { stdio: "inherit" });
  if (alt.status !== 0) process.exit(alt.status || 1);
  // 0.9.34: Update-Weg über eine Umbenennung hinweg (Fund Test-Labor) – startet die echte app.js, ~10 s
  const upd = spawnSync(process.execPath, [path.join(__dirname, "updateweg.test.js")], { stdio: "inherit" });
  if (upd.status !== 0) process.exit(upd.status || 1);
  // 0.9.31: Überwachung (Wartezeiten, Pause, später Wiederanlauf) – braucht ~30 s, kein Netz, keine Remote
  const sup = spawnSync(process.execPath, [path.join(__dirname, "ueberwachung.test.js")], { stdio: "inherit" });
  if (sup.status !== 0) process.exit(sup.status || 1);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "home-bridge-test-"));
  console.log(`\nGesamttest (Konfig-Ordner ${dir})`);
  start([path.join(__dirname, "schein-remote.js")], {}, path.join(dir, "schein-remote.log"));
  for (let i = 0; i < 40 && !(await up(MOCK + "/api/cfg/localization")); i++) await sleep(250);
  start(["driver.js"], { UC_CONFIG_HOME: dir, UC_CORE_URL: MOCK }, path.join(dir, "plugin.log"));
  let ready = false;
  for (let i = 0; i < 80 && !(ready = await up(WEB + "/info")); i++) await sleep(250);
  if (!ready) { console.error("Plugin startet nicht:\n" + fs.readFileSync(path.join(dir, "plugin.log"), "utf8").slice(-3000)); process.exit(1); }
  await sleep(1500); // Bridge fertig angekündigt

  const g = spawn(process.execPath, [path.join(__dirname, "gesamttest.js"), dir], { cwd: ROOT, stdio: "inherit" });
  const code = await new Promise((ok) => g.on("exit", ok));
  if (code !== 0) console.error("\nLetzte Zeilen Plugin-Protokoll:\n" + fs.readFileSync(path.join(dir, "plugin.log"), "utf8").slice(-3000));
  stopAll();
  await sleep(500);
  fs.rmSync(dir, { recursive: true, force: true });
  process.exit(code);
})().catch((e) => { console.error(e); process.exit(1); });
