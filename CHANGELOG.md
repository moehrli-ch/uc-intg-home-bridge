# Changelog

## 0.9.34 – 2026-12-15
- **The TV features no longer carry a provider name.** Which integration delivers the TV player is now a setting
  ("TV player to read from"); empty means the TV features stay off. Before, the plugin looked for one fixed
  integration id. Pick your player in the plugin's settings page and the buttons, sensors and box keys appear as
  before. Existing installations: choose the player once, the switch for the TV features follows automatically
- Entity names, settings and all texts now say "TV" instead of a brand name, in all twelve languages. The
  accessories keep their identity in Apple Home (their ids never came from the display name), so automations and
  pairings keep working – only the names shown change
- Test fixtures use an invented integration (`tvdienst_demo`) instead of a real one
- **An update from 0.9.32 confirms itself again.** The older version passes its own environment variable to the
  new one; after the rename the new version did not see it, so a working update was never confirmed and the old
  start-up code would have dropped it after two starts. Both the start-up code and the watchdog now accept the
  variable under its earlier name as well. The same applies to the watchdog's own child marker
- The bug report form no longer asks about an integration that is not published, and the development-only update
  server (which named neighbouring plugins and their ports) is no longer part of the repository
*DE: Die TV-Funktionen nennen keinen Anbieter mehr. Welche Integration die TV-Anzeige liefert, sagt jetzt eine
Einstellung („TV-Anzeige, aus der gelesen wird"); leer heisst: TV-Funktionen aus. Wer die Funktionen nutzt, wählt
seine Anzeige einmal aus, dann sind Tasten, Sensoren und Box-Tasten wieder da. In Apple Home bleiben die Geräte
dieselben (ihre Kennung hing nie am angezeigten Namen), nur die Namen heissen neu „TV".*

## 0.9.32 – 2026-12-14
- **Licence texts of three libraries were missing from the package.** The build dropped every `*.md` file inside
  `node_modules`, which also removed `ms/license.md`, `sax/LICENSE.md` and `source-map-support/LICENSE.md`.
  MIT and Blue Oak require the licence text to travel with the software, so the package now keeps every
  `LICENSE`/`LICENCE`/`COPYING` file. Two further libraries (`node-persist`, `qrcode-generator`) ship no licence
  file at all – their notices are now written out in `THIRD_PARTY_NOTICES.md`
- The trademark note covers the names the plugin mentions
- The README no longer links to the TV integration: that plugin is not published, so the link led nowhere
- **The version number now lives in `driver.json` and `package.json`** instead of only on the build command line. The
  build refuses to run when the two disagree, and a version passed as an argument is only checked against them. Anyone
  reading the source tree now sees the real version
- README and all twelve installation guides no longer call remote firmware 2.9.3 "currently beta firmware" and no
  longer send you to the *Beta updates* menu: the remote this was tested on now runs 2.14.0, five releases further on,
  so the note was out of date. The requirement itself – firmware 2.9.3 or newer for updates that keep the pairing –
  is unchanged
- Nothing changes in how the plugin works; this version exists for the paperwork of the first public release

  *Deutsch:* Nur Unterlagen und Rechtliches: drei Lizenztexte fehlten im Paket, weil der Paketbau alle
  `.md`-Dateien wegwarf; jetzt bleiben Lizenzdateien drin. Zwei Bibliotheken ohne eigene Lizenzdatei stehen neu im
  Hinweisblatt, der Markenhinweis deckt die genannten Namen, der tote Link aufs TV-Plugin ist raus, und
  die Versionsnummer steht jetzt fest in `driver.json`/`package.json`. Dazu sagen README und alle zwölf
  Anleitungen nicht mehr, die Firmware 2.9.3 sei „zurzeit Beta" – hier läuft längst 2.14.0. An der Funktion ändert
  sich nichts.

## 0.9.31 – 2026-11-19
- **Recovers faster and never gives up for good.** The plugin crashed once on 11 November, four seconds after the
  remote woke up: the mDNS library throws when the network interfaces are briefly inconsistent. The watchdog
  restarted it, but Apple Home was gone for about 7.6 s. The restart delay now rises (0.5 · 1 · 2 · 5 · 10 s)
  instead of always waiting 5 s, so a single crash costs about 3 s – and six crashes still need at least 18.5 s,
  so a few seconds of network disorder cannot burn the whole budget
- After six crashes in ten minutes the watchdog used to stop for good; it now pauses and tries again after ten
  minutes, with a clear log line
- A write error while logging (EPIPE, happens while the core shuts the driver down) no longer ends the process
- The log now shows when the remote subscribes to entities, and how long refreshing the states after a wake takes

## 0.9.30 – 2026-11-19
- The info page of the plugin (`:9561/info`, reachable without logging in when no access code is set) no longer
  contains the HomeKit pairing code once the bridge is paired. It is still there before pairing, where it is needed,
  and the settings page still shows it. Same rule the diagnostics file already follows

## 0.9.29 – 2026-10-20
- The bridge name is back in the setup: it is now the heading of the QR code field in the pairing step, where you
  look for it in the Home app – as a heading it costs no height
- Internal: the web configurator PIN field on the "More settings" page has its own id, so a client that sends extra
  values cannot end up on the wrong page; the test suite covers the new page layout

## 0.9.28 – 2026-10-18
Beta feedback (Issue 4) – thanks!
- Everything from 0.9.27 (see below), plus: when an update is pending **and** the bridge is already paired, the
  pairing code line is left out of the first setup page, so that page fits a small window too. Not yet paired? Then
  the code stays where it was

## 0.9.27 – 2026-10-18
Beta feedback (Issue 4) – thanks!
- **Every setup page now fits a small window.** Measured in a 538 px high window, where the configurator leaves only
  314 px for the page: 0.9.26 still lost 78 px at the top of the first page, and the QR code in the "Pair with Apple
  Home" step was clipped by 65 px. What sticks out at the top cannot be scrolled to, and the page loses half of
  whatever overflows
- The QR code is smaller (165 px on the first page, 132 px in the pairing step) and the pairing code and a short
  how-to now sit **below** the image in the same field, so the only thing that can be cut off is the field heading
- The pairing step lost the bridge name and the long instructions (the name is part of the short how-to)
- **More settings** is now two short pages: web configurator PIN and settings page address, then access code and
  power saving
- When an update is available, the version line and the checkbox are merged into one line

## 0.9.26 – 2026-10-18
Beta feedback (Issue 4) – thanks!
- **QR code is complete again during setup.** The web configurator centers a setup page vertically; if the page is
  taller than the window, the part above the top edge cannot be scrolled to. Since 0.9.24 the QR code was the first
  item, so it was the part that got cut off. The first page is short again now: QR code (pairing code is in its
  heading) plus a **More settings** switch. Everything that is rarely needed (web configurator PIN, settings page,
  access code, power saving, version) moved to a second page behind that switch
- When an **update** is available it comes first on page 1; the QR code is then shown in the "Pair with Apple Home"
  step and the pairing code says "QR code in the next step"
- **Already paired:** instead of showing nothing, the setup now explains why there is no QR code and how to pair again
  (settings page → "Reset pairing"). The hint is left out when "Start over" is offered anyway

## 0.9.25 – 2026-10-11
- After the setup the plugin waits 10 s (was 3 s) before a needed restart, so the remote can finish loading the entities
- No more renaming of the integration on the Remote Two (the name is "Home Bridge" on both models since 0.9.24)

## 0.9.24 – 2026-10-11
Beta feedback (Issue 4) – thanks!
- **Setup in steps:** the first page shows what you need at the top (QR code, bridge name, PIN, settings page), special
  cases below. Then the setup checks instead of finishing silently: no PIN → "PIN missing" step; not paired → "Pair with
  Apple Home" step that repeats until the Home app has paired (or "Pair later")
- General name **Home Bridge** in the integration list; the name in the Home app follows the model (Remote Two / Remote 3)
  from the very first start
- Adding the integration again after deleting it: **Start over** is now pre-selected, with a note that the old bridge has
  to be removed in the Home app (only the Home app can do that)
- The sensor shows a missing PIN; "Home: –" is gone (it was the last TV command from Apple Home and now only shows when
  there was one)
- "Reset pairing" on the settings page only shows when the bridge is paired
- Cancelling the setup no longer delays restarts and updates

## 0.9.23 – 2026-10-10
- Automatic updates from GitHub at most once per hour (GitHub allows 60 anonymous requests per hour for the whole home
  network); the Mac update server is still checked every 5 minutes
- A download with a wrong checksum is remembered and not downloaded again every 5 minutes (until the update link changes
  or the update is installed by hand)
- Double click on "Connect to the remote": only one key is created on the remote

## 0.9.22 – 2026-10-10
- **Automatic updates:** the Home Bridge checks the update link every 5 minutes and installs new versions by itself (SHA-256
  checked, never during the setup on the remote, never in deep sleep). Pairing and settings stay. Empty update link = off
- A version that fails to start twice is not downloaded again; the next newer version is

## 0.9.21 – 2026-10-10
- The QR code in the setup on the remote has a white border, so the camera finds it on the dark web configurator
- Remote Two: the integration is renamed right after the setup (before, it only happened at the next plugin start)
- A clean plugin stop no longer counts as an error in the diagnostics

## 0.9.20 – 2026-10-10
Beta feedback (Issue 4) – thanks!
- **Settings no longer jump back:** the configurator refilled the settings every 2 s (when no box address was set), and each
  section restarted the plugin on its own. Now there is **Save all** (one save, one restart) and a warning before leaving with
  unsaved changes
- New installations no longer get an automatic "Home 1" switch (existing switches stay)
- On the Remote Two the bridge is called "Home Bridge for Remote Two" – in the Home app and in the integration list of the remote
- The setup on the remote shows the bridge name and, before pairing, the **QR code** and how to pair in the Home app
- The plugin's own page is now called **Home Bridge settings page** (was "configurator", easily mixed up with the remote's
  web configurator) – in the page, the setup and all guides (12 languages)
- Adding the integration again after deleting it: the setup offers **Start over** (deletes pairing and settings) – never
  automatically, so nobody loses a pairing by accident
- Activity actions in the switch dropdowns say "– On" / "– Off"
- README: each installation step says where it happens (UC web configurator, Home Bridge settings page, Home app)
- *Deutsch:* „Alles speichern“, Einstellungen springen nicht mehr zurück; kein automatischer Schalter; Name nach Modell;
  „Neu beginnen“ nach dem Löschen; QR-Code in der Einrichtung; eigene Seite heisst „Einstellungsseite der Home Bridge“;
  Aktionen mit „– Ein/Aus“; Anleitung sagt bei jedem Schritt, wo

## 0.9.19 – 2026-10-10 (internal, not released)
Beta feedback (Issue 4) – first step, superseded the same evening
- Same subjects as 0.9.20: no automatic "Home 1" switch on new installations, bridge name follows the remote model,
  **Start over** after the integration was deleted, and **Save all** instead of a restart per section
- Not released: work on Issue 4 went on for another 24 minutes (QR code in the setup, renaming on the Remote Two,
  the plugin's own page renamed), so 0.9.20 carried all of it to GitHub and this package only reached the test lab
- *Deutsch:* nur ans Test-Labor; Inhalt ging mit 0.9.20 hinaus

## 0.9.18 – 2026-10-10
- Activity switches no longer drop to "off" for a few seconds while an activity starts or stops (Issue 3). Only the final
  states ON/OFF count; in between, the switch keeps what you chose in the Home app
- Setup on the remote: no restart while the remote is still finishing the setup (Issue 2 – "Json deserialize error" on the
  last page). Restarts needed after connecting (language, TV) now wait until the remote has
  taken over the entities after the setup (at most 60 s)
- "Activity is already running" from the remote is no longer reported as an error
- *Deutsch:* Aktivitätsschalter springen beim Starten nicht mehr kurz auf aus; kein Neustart mitten in der Einrichtung

## 0.9.17 – 2026-10-10 (internal, not released)
Issues 2 and 3 – first step, superseded after the test lab's check
- Same subjects as 0.9.18: an activity reporting an intermediate state (RUNNING) no longer counts as "off", and no
  restart while the remote is still waiting for the result of the setup
- Not released: the test lab reproduced both and the fix for Issue 2 was improved afterwards (the restart now waits
  until the remote has subscribed to the entities), so 0.9.18 eight minutes later was the released one
- *Deutsch:* nur ans Test-Labor; Inhalt ging mit 0.9.18 hinaus

## 0.9.16 – 2026-10-10
- Pairing code shown everywhere in the format of the Home app (1234-5678)
- Setup page: version line in the language of the remote (was English only)
- *Deutsch:* Kopplungscode überall im Format der Home-App, Versionszeile der Einrichtung in der Sprache der Remote

## 0.9.15 – 2026-10-10
- Fix (#1): connecting to the remote failed with `ALREADY_EXISTS` after the integration was deleted and installed again.
  The remote lists access keys page by page; an old key on a later page was not found and not replaced. The bridge now
  reads all pages, and if the remote still refuses, it uses a unique key name so the setup never fails because of it
  (such a key is cleaned up the next time you connect)
- *Deutsch:* Verbinden mit der Remote scheiterte nach Löschen und Neuinstallation mit „ALREADY_EXISTS“ – behoben (#1)

## 0.9.14 – 2026-10-10 (internal, not released)
Fix (#1) – first step, superseded three minutes later
- Same subject as 0.9.15: the access keys of the remote are read page by page, so an old key on a later page is found
  and replaced
- Not released: cleaning up emergency key names was added right after, so 0.9.15 was the package that went to GitHub
  and this one only reached the test lab
- *Deutsch:* nur ans Test-Labor; Inhalt ging mit 0.9.15 hinaus

## 0.9.13 – 2026-10-10
- Fix: the bridge no longer offers its own home switches as "functions of the remote" (since the new integration ID)
- Tests run on their own ports (configurable), so they can run next to other services
- Bug reports: issue forms 🐞 Bug / 💡 Idea / ✅ Beta feedback (German/English), beta checklist docs/BETA-CHECKLISTE.md,
  section "Report a problem" in the README
- Diagnostics file: remote model and firmware (no serial number, name or address), pairing state and the last errors with time
  (also failed updates, crashes and lost connections)
- *Deutsch:* Die eigenen Home-Schalter erscheinen nicht mehr in der Funktionsliste; Tests auf eigenen Ports; Meldeformulare,
  Beta-Checkliste, Diagnose mit Remote-Modell, Firmware und letzten Fehlern

## 0.9.12 – 2026-10-10 (internal, not released)
- Same subjects as 0.9.13: the bridge no longer offers its own home switches as "functions of the remote" (the filter
  only knew the old integration ID), tests run on their own ports, and the diagnostics file carries the remote's model
  and firmware
- Not released: the beta trial run in the test lab found more to add (failed updates and crashes belong in the
  diagnostics, README says where the address is), so all of it went out as 0.9.13 the same morning
- *Deutsch:* nur ans Test-Labor; Inhalt ging mit 0.9.13 hinaus

## 0.9.11 – 2026-10-06
- Box keys: if the TV box integration is restarting (update), the bridge reports it and does not open its own connection
  (which would make the TV ask "Allow USB debugging?" again). Own connection only with the TV box integration older than 0.5.55
- Box keys outside the fixed list are rejected in the configurator and never open an own connection
- Power-saving module 1.4 (no short "dark" flicker while the web app is open)
- *Deutsch:* startet the TV box integration gerade neu, meldet die Home Bridge das, statt selbst zu verbinden (keine Frage am TV); Stromspar-Baustein 1.4

## 0.9.10 – 2026-10-06
- Power-saving module 1.3: an open web app counts as "awake"; a HomeKit command keeps the bridge "awake" for 60 s.
  Only real commands count – a HomeKit hub (re)connecting does not
- *Deutsch:* Stromspar-Baustein 1.3; nur echte Apple-Home-Befehle halten 60 s „wach“, Verbindungen der Zentrale nicht

## 0.9.9 – 2026-10-06
- Box keys (e.g. the TV play switch) go through the TV box integration (0.5.55 or newer) and its existing box
  connection – the TV no longer asks "Allow USB debugging?" for the Home Bridge. Older versions: own connection as before
- Own box connection: only one connection at a time (pressing Play and Pause quickly used to ask twice on the TV)
- Power-saving module 1.2 (sleep time no longer counted twice in /energie.json)
- Docs: in deep sleep the Home app shows "No response" (tip: dock)
- *Deutsch:* Box-Tasten über the TV box integration (keine „USB-Debugging zulassen?“-Frage mehr), nie mehr doppelte Frage, Stromspar-Baustein 1.2

## 0.9.8 – 2026-10-06
- Live connection to the remote subscribes only to what it needs (activities, switches and – only with TV – the player)
  instead of everything: about 60 instead of 350 messages and 17 KB instead of 6.8 MB per minute. Messages of other
  entities are dropped before they are read in full
- *Deutsch:* Live-Verbindung nur noch mit den nötigen Kanälen statt „alles“ – deutlich weniger Rechenzeit (Akku)

## 0.9.7 – 2026-10-06
- **Power saving** (shared module 1.1, setting on the remote and in the configurator, on by default): while the remote display is
  dark, background checks run less often. Apple Home stays reachable – nothing is disconnected, also not in deep sleep
- Self-measurement at `http://<remote>:9561/energie.json` (no personal data) and in the diagnostics file
- *Deutsch:* Stromsparen (bei dunklem Display seltener prüfen, Apple Home bleibt erreichbar), Selbstmessung unter /energie.json

## 0.9.6 – 2026-10-05
- Setup on the remote with a wrong web configurator PIN now shows an error ("authorization") instead of finishing with OK
- Developer guide **docs/DEVELOPMENT.md** (architecture, HomeKit mapping, build, tests, CI)
- Tests in the repository (`npm test`: name tests + full test with a fake remote and a HomeKit client, no real devices)
- GitHub Actions: tests on every push; on a tag `v*` the package is built, checked and attached to the release
- *Deutsch:* falsche PIN bei der Einrichtung → Fehlermeldung auf der Remote; Entwickler-Unterlagen, Tests im Repo (`npm test`) und automatischer Bau auf GitHub

## 0.9.5 – 2026-10-04
- The info sensor on the remote shows code and pairing state right after setup (was empty until something changed)
- New guide **docs/KI-HILFE.md**: prompt to copy for Claude or another AI assistant (setup step by step, automations)
- *Deutsch:* Info-Sensor auf der Remote zeigt Code und Kopplung gleich nach der Einrichtung; neue Anleitung „Einrichtung mit KI-Hilfe“ (Prompt zum Kopieren)

## 0.9.4 – 2026-10-04
- Names in the language of the remote also when the remote sends regional codes (e.g. `de_DE`: "Kino" instead of "Cinema")
- Functions without a name are called "Activity", "Macro" … instead of "?"
- Names are cleaned for Apple Home (no emojis or symbols at the start or end, at most 64 characters)
- At most 149 devices per bridge (Apple Home limit) – anything beyond is left out and noted in the log
- TV information is read from the main integration only (the beta port 9558 no longer exists)
- *Deutsch:* Namen in der Sprache der Remote (auch bei de_DE), kein „?“ mehr, Namen für Apple Home bereinigt, höchstens 149 Geräte

## 0.9.3 – 2026-10-04
- **Language follows the remote** automatically (configurator, setup and accessory names); can still be chosen under
  *Settings → Language*. Before pairing, the configurator uses the browser language.
- The access key the plugin creates on the remote is now called "Home Bridge for Remote 3" (the old one is removed when
  you connect again)
- *Deutsch:* Sprache automatisch wie die Remote; Zugangsschlüssel heisst jetzt „Home Bridge for Remote 3“

## 0.9.2 – 2026-10-03
- New name **Home Bridge for Remote 3** (for Apple Home – unofficial, not certified). Apple does not allow its name as part
  of another product name. New integration ID `remote_home_bridge` (was `applehome_bridge`) and repository
  `uc-intg-home-bridge` – betas 0.9.0/0.9.1 do not update to it automatically, please install 0.9.2 once
- Texts written for first-time users: "web configurator PIN" with where to find it, you never type a key
- Duplicate names get a readable suffix ("TV activity" instead of an invisible space)
- Update search takes the highest version incl. pre-releases
- New sensor **Movie playing** (with the TV integration 0.5.3+): on while a feature film runs – e.g. dim the lights
- *Deutsch:* neuer Name „Home Bridge for Remote 3“ (Rechtliches), neue Kennung, verständlichere Texte, eindeutige Namen,
  neuer Sensor „Spielfilm läuft“ (mit TV ab 0.5.3)

## 0.9.1 – 2026-10-03
- Configurator easier to understand: "Getting started" card (pair → connect to the remote → choose functions) with
  ticks, "Connect to the remote" instead of "API key", technical settings folded under "More settings"
- Diagnostics file in the configurator; box address is taken from the TV integration automatically
- Unique names in all languages ("Pause starts" button vs. "TV paused" sensor)
- Fix: first start of a fresh installation (default switch list was missing)
- *Deutsch:* Konfigurator verständlicher („Erste Schritte“, „Mit der Remote verbinden“, „Weitere Einstellungen“),
  Diagnose-Datei, eindeutige Namen, Fehler beim allerersten Start behoben

## 0.9.0 – 2026-10-03 (first beta)
- HomeKit bridge on the remote (hap-nodejs): pairing with QR code or code, pairing survives updates
- Remote functions in Apple Home and Siri: activities (with state), macros, switches and buttons of all integrations,
  TV guide of players with a guide
- Own home switches (up to 100) with fixed numbers: on remote buttons/pages, actions on on/off (macro, activity),
  "follows activity", push button mode for scenes
- Optional TV (auto-detected): ad / mandatory ad / pause / play events and sensors, play/pause switch,
  box keys
- Live updates from the remote (WebSocket) instead of polling
- Web configurator (port 9561) with optional access code, 12 languages
- Self-update from GitHub releases incl. pre-releases, diagnostics file without secrets or addresses
