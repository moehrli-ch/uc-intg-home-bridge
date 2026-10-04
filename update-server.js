"use strict";
/**
 * Update-Quelle auf dem Mac für Apple Home Test (ab 0.2.0) – wie plugin/update-server.js von Blue TV, eigener Port 8770 (8765 Blue TV, 8766 Remote-App).
 * Start:   node update-server.js   → Update-Link in der Einrichtung: http://<Mac>:8770/ (immer die neueste Version)
 * Nur Lesen, nur applehome_test-*.tar.gz und .sha256 aus dist/. Beenden mit Ctrl+C.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = +process.env.PORT || 8770;
const DIST = path.join(__dirname, "dist");
const PKG = /^(applehome_test|applehome_bridge|remote_home_bridge)-v?[\d.]+(-aarch64)?\.tar\.gz$/; // 0.9.0: auch öffentliche Pakete

// 0.9.2: Pfad pro Kennung, z. B. http://<Mac>:8770/remote_home_bridge/ – sonst bekäme die Test-Version das öffentliche Paket
function latestFile(id) {
  return fs.readdirSync(DIST).filter((f) => PKG.test(f) && (!id || f.startsWith(id + "-")) && fs.existsSync(path.join(DIST, f + ".sha256")))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop();
}

http.createServer((req, res) => {
  // 0.9.2: Web-Konfigurator der Remote darf Pakete holen (Erstinstallation per Browser, ohne Datei-Auswahl)
  if (/^http:\/\/192\.168\.\d+\.\d+$/.test(req.headers.origin || "")) res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
  let name = decodeURIComponent((req.url || "").split("?")[0].replace(/^\/+/, ""));
  const m = /^([a-z_]+)\/(.*)$/.exec(name); const id = m ? m[1] : null; if (m) name = m[2];
  if (name === "latest.json") {
    const f = latestFile(id || "applehome_test"); // ohne Pfad: wie bisher die Test-Version
    console.log(new Date().toISOString(), req.socket.remoteAddress, "fragt neueste Version:", f);
    res.writeHead(f ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(f ? { version: /-v?(\d+\.\d+\.\d+)(-aarch64)?\.tar\.gz$/.exec(f)[1], file: f } : {}));
    return;
  }
  if (!/^(applehome_test|applehome_bridge|remote_home_bridge)-v?[\d.]+(-aarch64)?\.tar\.gz(\.sha256)?$/.test(name) || !fs.existsSync(path.join(DIST, name))) {
    res.writeHead(404); res.end("nicht gefunden"); return;
  }
  console.log(new Date().toISOString(), req.socket.remoteAddress, "holt", name);
  res.writeHead(200, { "Content-Type": name.endsWith(".sha256") ? "text/plain" : "application/gzip" });
  fs.createReadStream(path.join(DIST, name)).pipe(res);
}).listen(PORT, () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === "IPv4" && !a.internal).map((a) => a.address);
  console.log(`Update-Server Apple Home Test läuft (neueste Version: ${latestFile() || "keine"}). Update-Link:`);
  for (const ip of ips) console.log(`  http://${ip}:${PORT}/`);
});
