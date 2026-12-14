"use strict";
// Überwachung (src/supervisor.js) ohne echtes Plugin prüfen: Ein Kind, das sofort abstürzt, läuft gegen die
// Überwachung. Geprüft wird, was am 19.11.2026 gemessen wurde (Issue: Absturz beim Aufwachen, 11.11.):
//  - ansteigende Wartezeit 0,5 · 1 · 2 · 5 · 10 s statt fester 5 s
//  - nach dem sechsten Absturz in 10 min: Pause statt endgültigem Ende, danach EIN später Wiederanlauf
// Läuft in Sekunden, weil der späte Wiederanlauf über HB_WIEDERANLAUF_MS verkürzt wird.
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "home-bridge-ueberwachung-"));
const kind = path.join(dir, "kind.js");
fs.writeFileSync(kind, `const sup = require(${JSON.stringify(path.join(__dirname, "..", "src", "supervisor.js"))});
if (!sup.takeOver()) { console.log("KIND"); setTimeout(() => process.exit(1), 50); }
`);

let fails = 0;
const check = (ok, text) => { console.log(ok ? "  ✅" : "  ❌", text); if (!ok) fails++; };

(async () => {
  console.log("\nÜberwachung (Abstürze, Wartezeiten, später Wiederanlauf)");
  const p = spawn(process.execPath, [kind], { cwd: dir, env: { ...process.env, UC_CONFIG_HOME: dir, HB_WIEDERANLAUF_MS: "3000" }, stdio: ["ignore", "pipe", "pipe"] });
  let aus = "";
  p.stdout.on("data", (d) => { aus += d; });
  p.stderr.on("data", (d) => { aus += d; });
  await new Promise((r) => setTimeout(r, 30000));
  p.kill("SIGKILL");

  const wartezeiten = [...aus.matchAll(/→ Neustart in ([\d.]+) s \(Absturz (\d+)/g)].map((m) => +m[1]);
  check(JSON.stringify(wartezeiten.slice(0, 5)) === JSON.stringify([0.5, 1, 2, 5, 10]),
    `Wartezeit steigt an: ${wartezeiten.slice(0, 5).join(" · ") || "nichts gefunden"} s`);

  const pause = /Zu viele Abstürze \(6 in 10 min\) → Pause, nächster Versuch in 3 s/.test(aus);
  check(pause, "nach dem sechsten Absturz: Pause mit Ansage statt endgültigem Ende");

  // Der späte Wiederanlauf darf GENAU ein Kind starten (zwei Zeitgeber wären zwei Kinder – am 19.11. so gefunden)
  const nachPause = aus.split("→ Pause")[1] || "";
  check(/Plugin gestartet, pid/.test(nachPause), "später Wiederanlauf kommt überhaupt");
  // Zwischen der Pause und dem nächsten Absturz darf GENAU ein Kind starten – zwei Zeitgeber wären zwei Kinder,
  // die dann nebeneinander laufen (beim Messen am 19.11. genau so gefunden und behoben).
  const bisAbsturz = nachPause.split("Plugin beendet")[0] || "";
  const ersteStarts = (bisAbsturz.match(/Plugin gestartet, pid/g) || []).length;
  check(ersteStarts === 1, `nach der Pause startet genau ein Kind (gezählt: ${ersteStarts})`);

  fs.rmSync(dir, { recursive: true, force: true });
  console.log(fails ? `❌ ${fails} Fehler` : "✅ Überwachung bestanden");
  process.exit(fails ? 1 : 0);
})();
