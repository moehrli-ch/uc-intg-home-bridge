"use strict";
/**
 * 0.9.34: Einstellungen aus älteren Fassungen übernehmen.
 *
 * Bis 0.9.32 trugen zwei Einstellungen den Namen des Anbieters im Schlüssel. Der steht hier mit Absicht nicht,
 * auch nicht als Kommentar – darum wird nicht nach dem alten Namen gesucht, sondern nach jedem Schlüssel, der
 * auf den neuen Namen endet (Gross-/Kleinschreibung egal). Ohne das stünde nach einem Update die Auswahl der
 * TV-Anzeige leer da und die TV-Funktionen wären stillschweigend aus.
 *
 * Nur übernehmen, nie überschreiben: ist der neue Schlüssel schon da, bleibt er.
 */
function uebernehmen(cfg, namen = ["tvEntity", "tvOn"]) {
  if (!cfg || typeof cfg !== "object") return cfg;
  for (const neu of namen) {
    if (Object.prototype.hasOwnProperty.call(cfg, neu)) continue;
    const alt = Object.keys(cfg).find((k) => k !== neu && k.length > neu.length && k.toLowerCase().endsWith(neu.toLowerCase()));
    if (alt !== undefined) cfg[neu] = cfg[alt];
  }
  return cfg;
}
/**
 * Dasselbe für Umgebungsvariablen (Fund Test-Labor 15.12.2026): Beim Update startet der Startteil der ALTEN
 * Fassung den neuen Stand und reicht die Variablen weiter, die er kennt. Hiessen sie dort anders, sieht der neue
 * Stand nichts – 0.9.34 liefe einwandfrei, bestätigte sich aber nie, und der alte Startteil würde das Update nach
 * zwei Versuchen wegwerfen. Darum wird nicht nach dem alten Namen gesucht, sondern nach jeder Variablen, deren
 * Name auf denselben Teil hinter dem ersten Unterstrich endet (…_UPDATE_VERSION, …_CHILD). Das greift auch bei
 * der nächsten Umbenennung.
 */
function umgebung(name, env = process.env) {
  if (env[name] !== undefined) return env[name];
  const i = name.indexOf("_");
  if (i < 1) return undefined;
  const ende = name.slice(i); // z. B. "_UPDATE_VERSION"
  const alt = Object.keys(env).find((k) => k !== name && k.length > ende.length && k.endsWith(ende));
  return alt === undefined ? undefined : env[alt];
}

module.exports = { uebernehmen, umgebung };
