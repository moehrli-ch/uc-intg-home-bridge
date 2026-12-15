"use strict";
// Prüft die Übernahme alter Einstellungsnamen (0.9.34). Ohne Netz, ohne Remote.
const path = require("path");
const { uebernehmen, umgebung } = require(path.join(__dirname, "..", "src", "altkonfig.js"));
let fehler = 0;
const check = (ok, text) => { console.log(`  ${ok ? "✅" : "❌"} ${text}`); if (!ok) fehler++; };

// 1. alter Name mit Vorsatz → Wert wird übernommen
const a = uebernehmen({ xytvEntity: "fremddienst.main.tv", xytvOn: true });
check(a.tvEntity === "fremddienst.main.tv", "alter Schlüssel mit Vorsatz → Wert übernommen");
check(a.tvOn === true, "zweiter alter Schlüssel ebenso");
// 2. neuer Name da → bleibt, auch wenn ein alter daneben liegt
const b = uebernehmen({ tvEntity: "neu.main.tv", xytvEntity: "alt.main.tv" });
check(b.tvEntity === "neu.main.tv", "vorhandener neuer Schlüssel wird nicht überschrieben");
// 3. leerer Wert ist auch ein Wert und zählt als vorhanden
const c = uebernehmen({ tvEntity: "", xytvEntity: "alt.main.tv" });
check(c.tvEntity === "", "ausdrücklich leer gesetzt bleibt leer");
// 4. nichts Passendes → nichts erfunden
const d = uebernehmen({ lang: "de" });
check(!("tvEntity" in d) && !("tvOn" in d), "ohne alten Schlüssel wird nichts erfunden");
// 5. der Schlüssel darf nicht sich selbst finden
const e = uebernehmen({ tvOn: false });
check(e.tvOn === false, "gleicher Name findet nicht sich selbst");

// 6. Umgebungsvariablen: der Fall aus dem Laborbericht (alte Fassung startet den neuen Stand)
const altEnv = { XYZ_UPDATE_VERSION: "0.9.34", XYZ_CHILD: "1" };
check(umgebung("HB_UPDATE_VERSION", altEnv) === "0.9.34", "Update-Version aus dem alten Variablennamen");
check(umgebung("HB_CHILD", altEnv) === "1", "Kind-Markierung aus dem alten Variablennamen");
check(umgebung("HB_UPDATE_VERSION", { HB_UPDATE_VERSION: "neu", XYZ_UPDATE_VERSION: "alt" }) === "neu",
  "eigener Name sticht den alten");
check(umgebung("HB_CHILD", { HB_WEB_PORT: "1" }) === undefined, "ohne passende Variable kommt nichts");
check(umgebung("HB_CHILD", { CHILD: "1" }) === undefined, "ein blosses „CHILD“ ohne Vorsatz zählt nicht");
check(umgebung("HB_UPDATE_VERSION", { HB_UPDATE_FIRST_MS: "1" }) === undefined, "ähnlicher Name, anderes Ende: nein");

console.log(fehler ? `❌ Übernahme: ${fehler} Fehler` : "✅ Übernahme alter Einstellungen bestanden");
process.exit(fehler ? 1 : 0);
