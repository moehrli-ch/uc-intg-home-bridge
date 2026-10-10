"use strict";
/**
 * 0.3.0 Selbst-Update: neue Plugin-Version laden, prüfen, in UC_CONFIG_HOME/updates/<version>/ ablegen und neu starten.
 * Der feste Startteil (driver.js = Loader) startet danach die neue Version; startet sie nicht, fällt er auf die
 * mitgelieferte Version zurück (siehe driver.js). Einstellungen, ADB-Schlüssel und Entity-IDs bleiben → Aktivitäten
 * und Kopplung bleiben unverändert.
 *
 * Quelle (Einstellung „Update-Link“):
 *  - Ordner mit latest.json, z. B. Update-Server auf dem Mac http://<Mac>:8765/ (plugin/update-server.js)
 *  - direkte Paket-Adresse …/bluetv_swisscom-<version>.tar.gz
 *  - GitHub-Projekt https://github.com/<besitzer>/<projekt> → neueste Veröffentlichung
 * Pflicht: daneben die Prüfsumme <paket>.sha256 (erzeugt build.sh). Ohne passende Prüfsumme wird nichts installiert.
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const http = require("http");
const https = require("https");

// 0.4.0: Kennung aus driver.json – die Beta (bluetv_swisscom_beta) nimmt nur Beta-Pakete, die normale nur normale
const DRIVER_ID = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "driver.json"), "utf8")).driver_id;
const MAX_BYTES = 60 * 1024 * 1024;

const updatesDir = (configDir) => path.join(configDir, "updates");
const stateFile = (configDir) => path.join(updatesDir(configDir), "current.json");

/** Versionen vergleichen ("0.3.10" > "0.3.9") */
function newer(a, b) {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

/** Datei/Seite laden (folgt Weiterleitungen, z. B. GitHub → Speicher) */
function fetch(url, { json = false, max = MAX_BYTES, hops = 5 } = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith("https:") ? https : url.startsWith("http:") ? http : null;
    if (!lib) { reject(new Error("Link muss mit http:// oder https:// beginnen")); return; }
    const req = lib.get(url, { timeout: 30000, headers: { "User-Agent": "bluetv-remote3", Accept: json ? "application/vnd.github+json" : "*/*" } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && hops > 0) {
        res.resume();
        resolve(fetch(new URL(res.headers.location, url).toString(), { json, max, hops: hops - 1 }));
        return;
      }
      if (res.statusCode !== 200) { res.resume(); reject(new Error(`HTTP ${res.statusCode}: ${url}`)); return; }
      const chunks = []; let n = 0;
      res.on("data", (c) => { n += c.length; if (n > max) req.destroy(new Error("Datei zu gross")); else chunks.push(c); });
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (!json) { resolve(buf); return; }
        try { resolve(JSON.parse(buf.toString("utf8"))); } catch (e) { reject(e); }
      });
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("Zeitüberschreitung")));
    req.on("error", reject);
  });
}

/** Update-Link → { version, url, shaUrl } */
async function resolveSource(link) {
  link = String(link || "").trim();
  if (!link) throw new Error("Kein Update-Link eingestellt (Setup starten)");
  const gh = /^https?:\/\/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?\/?$/.exec(link);
  if (gh) {
    // /releases statt /releases/latest: „latest“ übergeht Beta-Versionen (Pre-release) – wie die Remote-App
    const liste = await fetch(`https://api.github.com/repos/${gh[1]}/${gh[2]}/releases?per_page=10`, { json: true, max: 4e6 });
    const re = new RegExp(`^${DRIVER_ID}-v?(\\d+\\.\\d+\\.\\d+)(?:-aarch64)?\\.tar\\.gz$`); // auch „-v0.9.0-aarch64“
    // höchste Version (inkl. Pre-release) statt der zuletzt erstellten – sicher auch bei nachträglich korrigierten Releases
    const rel = (Array.isArray(liste) ? liste : []).filter((r) => !r.draft && (r.assets || []).some((x) => re.test(x.name)))
      .map((r) => ({ r, v: re.exec(r.assets.find((x) => re.test(x.name)).name)[1] }))
      .sort((a, b) => (newer(a.v, b.v) ? -1 : newer(b.v, a.v) ? 1 : 0))[0]?.r || {};
    const pkg = (rel.assets || []).find((a) => re.test(a.name));
    const sha = pkg && (rel.assets || []).find((a) => a.name === pkg.name + ".sha256");
    if (!pkg || !sha) throw new Error("GitHub: kein Paket mit .sha256 in der neuesten Veröffentlichung");
    return { version: re.exec(pkg.name)[1], url: pkg.browser_download_url, shaUrl: sha.browser_download_url };
  }
  const m = /-v?(\d+\.\d+\.\d+)(?:-aarch64)?\.tar\.gz(?:[?#].*)?$/.exec(link);
  if (m) return { version: m[1], url: link, shaUrl: link.replace(/(\.tar\.gz)([?#].*)?$/, "$1.sha256$2") };
  // Ordner-Link (z. B. Update-Server auf dem Mac http://<Mac>:8765/) → latest.json nennt die neueste Version
  const base = link.endsWith("/") ? link : link + "/";
  const l = await fetch(base + "latest.json", { json: true, max: 1e5 });
  if (!l?.version || !l.file) throw new Error("Update-Quelle hat keine Version");
  const url = new URL(l.file, base).toString(); // Paketname egal (alt oder „-v…-aarch64“)
  return { version: l.version, url, shaUrl: url + ".sha256" };
}

/** Minimaler tar-Leser (ustar/pax/GNU), nur Dateien und Ordner; Symlinks werden ausgelassen. */
function untar(buf, dest) {
  let off = 0, longName = null, paxPath = null, files = 0;
  const root = path.resolve(dest);
  while (off + 512 <= buf.length) {
    const h = buf.subarray(off, off + 512);
    if (h.every((b) => b === 0)) break;
    const str = (a, l) => h.subarray(a, a + l).toString("utf8").replace(/\0.*$/s, "");
    const size = parseInt(str(124, 12).trim() || "0", 8);
    const type = String.fromCharCode(h[156] || 48);
    const data = buf.subarray(off + 512, off + 512 + size);
    off += 512 + Math.ceil(size / 512) * 512;
    if (type === "x") { const p = /\d+ path=([^\n]*)\n/.exec(data.toString("utf8")); paxPath = p ? p[1] : null; continue; }
    if (type === "g") continue;
    if (type === "L") { longName = data.toString("utf8").replace(/\0.*$/s, ""); continue; }
    const prefix = str(345, 155);
    let name = paxPath || longName || (prefix ? prefix + "/" : "") + str(0, 100);
    paxPath = longName = null;
    name = name.replace(/^\.\//, "");
    if (!name || name.split("/").some((p) => p === "..")) continue;
    const target = path.resolve(root, name);
    if (!target.startsWith(root + path.sep)) continue;
    if (type === "5") fs.mkdirSync(target, { recursive: true });
    else if (type === "0" || type === "\0" || type === "7") {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, data);
      files++;
    }
  }
  return files;
}

/**
 * Nach Update suchen und installieren.
 * @returns {Promise<{status:"current"|"installed"|"bad"|"skipped", version:string}>} wirft mit verständlicher Meldung bei Fehlern
 */
async function update({ link, configDir, currentVersion, skip = "", log = () => {} }) {
  const src = await resolveSource(link);
  if (!newer(src.version, currentVersion)) return { status: "current", version: src.version };
  // 0.9.22 (wie Spiele): Version ist zweimal nicht richtig gestartet (Loader hat sie als „bad“ markiert) → nicht immer wieder
  // installieren (sonst beim automatischen Update alle 5 min: laden, neu starten, abstürzen). Erst eine NOCH neuere wird geholt.
  const alt = readState(configDir);
  if (alt && alt.state === "bad" && alt.version === src.version) return { status: "bad", version: src.version };
  if (skip && skip === src.version) return { status: "skipped", version: src.version }; // 0.9.23: schon abgelehnt (Prüfsumme)
  log(`Update: lade ${src.version} von ${src.url}`);
  const [pkg, shaTxt] = await Promise.all([fetch(src.url), fetch(src.shaUrl, { max: 1e5 })]);
  const want = (/^[0-9a-f]{64}/i.exec(shaTxt.toString("utf8").trim()) || [])[0]?.toLowerCase();
  const got = crypto.createHash("sha256").update(pkg).digest("hex");
  if (!want || want !== got) throw Object.assign(new Error("Prüfsumme stimmt nicht – Update nicht installiert"), { version: src.version });
  const base = updatesDir(configDir);
  const tmp = path.join(base, src.version + ".tmp"), dir = path.join(base, src.version);
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const n = untar(zlib.gunzipSync(pkg), tmp);
  const info = JSON.parse(fs.readFileSync(path.join(tmp, "driver.json"), "utf8"));
  if (info.driver_id !== DRIVER_ID) throw new Error("Falsches Paket (" + info.driver_id + ")");
  if (info.version !== src.version) throw new Error(`Paket meldet Version ${info.version} statt ${src.version}`);
  if (!fs.existsSync(path.join(tmp, "bin", "app.js"))) throw new Error("Paket zu alt für Selbst-Update");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.renameSync(tmp, dir);
  writeState(configDir, { version: src.version, dir, state: "new", tries: 0, installedAt: new Date().toISOString() });
  cleanup(configDir, src.version);
  log(`Update: ${src.version} installiert (${n} Dateien, SHA-256 ok)`);
  return { status: "installed", version: src.version };
}

function readState(configDir) {
  try { return JSON.parse(fs.readFileSync(stateFile(configDir), "utf8")); } catch { return null; }
}
function writeState(configDir, s) {
  fs.mkdirSync(updatesDir(configDir), { recursive: true });
  fs.writeFileSync(stateFile(configDir), JSON.stringify(s, null, 2));
}

/** Nur die aktuelle und die vorherige Update-Version behalten */
function cleanup(configDir, keep) {
  const base = updatesDir(configDir);
  const dirs = fs.readdirSync(base).filter((d) => /^\d+\.\d+\.\d+$/.test(d) && d !== keep).sort((a, b) => (newer(a, b) ? -1 : 1));
  for (const d of dirs.slice(1)) fs.rmSync(path.join(base, d), { recursive: true, force: true });
  for (const d of fs.readdirSync(base)) if (d.endsWith(".tmp")) fs.rmSync(path.join(base, d), { recursive: true, force: true });
}

/** Die laufende Update-Version hat sich bewährt (vom Treiber nach dem Start aufgerufen) */
function markGood(configDir, version) {
  const s = readState(configDir);
  if (s && s.version === version && s.state !== "ok") writeState(configDir, { ...s, state: "ok", tries: 0 });
}

module.exports = { update, newer, readState, writeState, markGood, untar, resolveSource };
