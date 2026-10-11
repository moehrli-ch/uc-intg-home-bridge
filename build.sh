#!/bin/bash
# Baut das Paket für die Remote 3 / Remote Two.
#   ./build.sh                 → privates Test-Paket dist/applehome_test-<version>.tar.gz (mit Box-Schlüssel, nie weitergeben)
#   ./build.sh --public 0.9.2  → öffentliches Paket dist/remote_home_bridge-v0.9.2-aarch64.tar.gz (ohne Box-Schlüssel)
# Installation: Web-Konfigurator → Integrationen → Hinzufügen → Eigene installieren (nur beim ersten Mal, danach Selbst-Update)
set -e
cd "$(dirname "$0")"
NODE=${NODE:-$(command -v node || echo ~/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node)}
if [ "$1" = "--public" ]; then
  PUBLIC=1; V="$2"; ID=remote_home_bridge; FILE="$ID-v$V-aarch64.tar.gz"
  [[ "$V" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "FEHLER: Version angeben, z. B. ./build.sh --public 0.9.0"; exit 1; }
else
  PUBLIC=0; V=$(grep -m1 '"version"' driver.json | sed -E 's/.*"([0-9.]+)".*/\1/'); ID=applehome_test; FILE="$ID-$V.tar.gz"
fi
# Bestehende Pakete nie überschreiben (jede Änderung = neue Versionsnummer)
if [ -f "dist/$FILE" ]; then echo "FEHLER: dist/$FILE existiert schon – Version erhöhen!"; exit 1; fi
rm -rf dist/pkg && mkdir -p dist/pkg/bin
cp driver.js app.js package.json dist/pkg/bin/ # driver.js = Loader, app.js = Hauptprogramm
cp -R src web dist/pkg/bin/
if [ $PUBLIC = 1 ]; then
  # öffentliche Kennung, Name und Version (Vorgabe ../VEROEFFENTLICHUNG_PLAN.md), kein persönlicher Box-Schlüssel
  "$NODE" -e '
    const fs = require("fs"); const [v] = process.argv.slice(1);
    const d = JSON.parse(fs.readFileSync("driver.json", "utf8"));
    d.driver_id = "remote_home_bridge"; d.version = v; // 0.9.2: vorher applehome_bridge (Rechts-Check: kein „Apple“ im Namen)
    for (const l of Object.keys(d.name)) d.name[l] = "Home Bridge"; // 0.9.24 (Issue 4): allgemein, passt auf Remote Two und Remote 3
    d.release_date = new Date().toISOString().slice(0, 10);
    fs.writeFileSync("dist/pkg/driver.json", JSON.stringify(d, null, 2) + "\n");
    const p = JSON.parse(fs.readFileSync("package.json", "utf8")); p.name = "uc-intg-home-bridge"; p.version = v;
    p.description = "Home Bridge for Remote 3 – HomeKit bridge for Apple Home (unofficial, not certified)"; p.license = "MIT";
    delete p.devDependencies; p.scripts = { start: "node driver.js" }; // Testwerkzeuge gehören nicht ins Paket
    fs.writeFileSync("dist/pkg/bin/package.json", JSON.stringify(p, null, 2) + "\n");' "$V"
  cp dist/pkg/driver.json dist/pkg/bin/
  for f in LICENSE THIRD_PARTY_NOTICES.md; do [ -f "$f" ] && cp "$f" dist/pkg/bin/; done
else
  cp driver.json dist/pkg/ && cp driver.json dist/pkg/bin/
  cp -R assets dist/pkg/bin/ # persönlicher Box-Schlüssel – nur im privaten Test-Paket
fi
# Nur Laufzeit-Teile, ohne Symlinks, Typen, Karten, Doku
# node_modules/ mit Schrägstrich: folgt auch einem Verweis node_modules → node_modules.nosync (Mac: iCloud lagert sonst aus)
mkdir -p dist/pkg/bin/node_modules
rsync -a --no-links --exclude ".bin" --exclude ".package-lock.json" --exclude "*.md" --exclude "*.ts" --exclude "*.map" --exclude "test" --exclude "*.d.ts" node_modules/ dist/pkg/bin/node_modules/
find dist/pkg -name ".DS_Store" -delete
find dist/pkg -type d -empty -delete # leere Ordner, die npm ci --omit=dev stehen lässt
if [ $PUBLIC = 1 ] && [ -e dist/pkg/bin/assets/adbkey.pem ]; then echo "FEHLER: Box-Schlüssel im öffentlichen Paket!"; exit 1; fi
( cd dist/pkg && COPYFILE_DISABLE=1 tar --no-xattrs -czf "../$FILE" driver.json bin )
du -sh dist/pkg/bin/node_modules
rm -rf dist/pkg
( cd dist && shasum -a 256 "$FILE" > "$FILE.sha256" )
ls -la "dist/$FILE"
