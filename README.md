# Home Bridge for Remote 3 – for Apple Home

[![Release](https://img.shields.io/github/v/release/moehrli-ch/uc-intg-home-bridge?include_prereleases&label=release)](../../releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE) ![Remote 3 / Remote Two](https://img.shields.io/badge/Unfolded%20Circle-Remote%203%20%2F%20Remote%20Two-555) [![Community forum](https://img.shields.io/badge/community-forum-orange)](https://unfolded.community/t/coming-soon-as-beta-remote-web-app-games-apple-home-bridge-swisscom-blue-tv-for-remote-3-remote-two-testers-wanted/6349) [![Buy me a coffee](https://img.shields.io/badge/Ko--fi-Buy%20me%20a%20coffee-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/moehrli)

**For Apple Home – unofficial, not certified.** Not made or supported by Unfolded Circle or Apple. Works on the Remote 3
(tested) and the Remote Two (not tested yet). Status: **beta** (0.9.x).

Brings your Unfolded Circle remote into **Apple Home** – a small HomeKit bridge that runs **as an integration on the remote
itself**. No Homebridge, no extra computer, no cloud, no account.

🇩🇪 [Deutsche Kurzanleitung weiter unten](#deutsch)

**Installation guide in your language:** [Deutsch](docs/INSTALL.de.md) · [English](docs/INSTALL.en.md) · [Français](docs/INSTALL.fr.md) · [Italiano](docs/INSTALL.it.md) · [Español](docs/INSTALL.es.md) · [Português](docs/INSTALL.pt.md) · [Nederlands](docs/INSTALL.nl.md) · [Dansk](docs/INSTALL.da.md) · [Svenska](docs/INSTALL.sv.md) · [Norsk](docs/INSTALL.no.md) · [Polski](docs/INSTALL.pl.md) · [Magyar](docs/INSTALL.hu.md)

## What you can do

- **Remote functions in Apple Home and Siri:** activities (on/off with state), macros, and switches/buttons of all your
  integrations appear as accessories – *"Hey Siri, turn on Blu-ray"*, *"… turn on Cinema"* (macro).
- **Remote buttons for Apple Home:** create your own *home switches* (up to 100), put them on remote buttons or pages and
  use them in Apple Home automations – e.g. a remote button switches your Hue/Eve/… lamp or a scene.
- **Actions per switch:** when a home switch is turned on/off (by Apple Home, Siri, the remote or the configurator) start a
  remote macro or activity.
- **"Follows activity":** a home switch is on while an activity runs – e.g. *Blu-ray starts → blinds down*.
- **Push button mode** for scenes (turns itself off after 1 s), e.g. *"Living room Northern Lights"*.
- **Optional – Swisscom blue TV** (only if the [blue TV integration](https://github.com/moehrli-ch/uc-intg-swisscom-bluetv)
  is installed; detected automatically): buttons *Ad starts*, *Ad over*, *Mandatory ad starts*, *Pause starts*,
  *Playing again*, sensors *Ad running*, *Blue TV paused*, *Movie playing* (blue TV 0.5.3+), and a *Blue TV* play/pause switch – e.g.
  **pause → hallway light on**, **ad → lights brighter**.
- Web configurator in the browser (`http://<remote>:9561`): switches, actions, functions, **QR code for pairing**, settings,
  updates, log; optional access code.
- 12 languages (de, en, fr, it, es, nl, da, sv, no, pl, pt, hu) – follows the language of the remote automatically.
- Self-update from GitHub releases (incl. beta pre-releases) – the pairing is kept. Diagnostics file for bug reports.

## Requirements

- Unfolded Circle **Remote 3** (tested, firmware 2.8.x) or **Remote Two** (should work, not tested yet)
- Apple Home with a **home hub** (Apple TV or HomePod) – needed for automations
- The **web configurator PIN** of the remote (number code, shown on the remote under *Settings → Web configurator*;
  it is only used once and not stored)

## Installation

1. Download `remote_home_bridge-v<version>-aarch64.tar.gz` from the [Releases](../../releases).
2. Web configurator of the remote → **Integrations → Add new → Install custom** → choose the file.
3. Setup: the page shows the **pairing code** and the address of the configurator. Click *Next*.
4. Open **`http://<IP of your remote>:9561`** (type `http://`).
5. **Pair:** iPhone → Home app → **+ → Add Accessory** → scan the **QR code** shown in the configurator
   (or *More options* → *Home Bridge for Remote 3* → enter the code). Confirm *Add anyway* (uncertified accessory).
6. Configurator → **Settings → Connection to the remote**: enter the **web configurator PIN** (number code, shown on the
   remote under *Settings → Web configurator*) → **Connect to the remote**. The plugin creates its own access key – you
   never have to type a key; the PIN is not stored. Needed for activities, macros, switches of other integrations and blue TV.
7. Configurator → **Functions**: tick what should appear in Apple Home → *Save*.

Prefer to be guided? Prompt to copy for Claude & co.: [docs/KI-HILFE.md](docs/KI-HILFE.md#prompt-to-copy-english)

> ⚠️ Install only once. **Never re-upload a new version** – the remote deletes the integration's data and with it the
> pairing. New versions come via self-update (configurator → Settings → *Install update*).

## Examples for Apple Home automations

- **Remote button → lamp:** configurator: home switch *Lamp TV* → remote: put it on a button (*toggle*) →
  Home app: Automation → *An accessory is controlled* → *Lamp TV* turns on → your lamp on (and a second one for off).
- **Scene / colours:** home switch *Northern Lights* as *push button* → automation *turns on* → scene *Northern Lights*.
- **Blu-ray → blinds down:** home switch *Blu-ray running*, *Follows activity* = Blu-ray → automation → blinds close.
- **Movie starts → lights dimmed:** *A sensor detects something* → *Movie playing* → lights 20 %.
- **blue TV pause → hallway light on:** *A sensor detects something* → *Blue TV paused* → light on;
  *stops detecting* → light off.

## Good to know

- The bridge only answers while the remote is **awake**. If the remote sleeps (out of the dock, not used) or the
  battery is empty, Apple Home shows *No response* until you pick up the remote. In the dock it is always reachable.
  Confirmed in the beta: in deep sleep the Home app shows *No response* and Siri cannot switch these accessories.
  Tip: keep the remote in the dock when automations or Siri should work all the time.
- Apple Home keeps its own names: renaming a switch in the configurator later does not rename it in the Home app.
- blue TV box keys (Play, Pause, …) use ADB like the blue TV integration; the first time the TV asks to *allow USB
  debugging* (tick *Always allow*).
- Plain `http` in the local network. No data leaves your home network; nothing is sent automatically – also not the
  diagnostics file.

## Beta test

Please go through the **[beta checklist](docs/BETA-CHECKLISTE.md)** (about 10 minutes, German and English) and
report the result with the form **✅ Beta feedback** under [Issues → New issue](../../issues/new/choose).

## Support / Feedback

- Questions and ideas: [Unfolded Circle community forum](https://unfolded.community/t/coming-soon-as-beta-remote-web-app-games-apple-home-bridge-swisscom-blue-tv-for-remote-3-remote-two-testers-wanted/6349) (German: [Deutsches Forum](https://unfolded.community/t/deutsches-forum/638))
- Problems: [open an issue](../../issues/new/choose) with the diagnostics file (see below)
- Discord: follows
- Enjoying the plugin? A coffee is always appreciated: [ko-fi.com/moehrli](https://ko-fi.com/moehrli)

## Report a problem

1. Get the **diagnostics file**: open the configurator (`http://<IP of your remote>:9561` – it is the same address you use for
   the web configurator of the remote, with `:9561` added; the Home Bridge setup on the remote also shows it) → **Settings** →
   **Diagnostics for bug report**. A file `home-bridge-diagnose-<date>.json` is downloaded. It contains no pairing
   data, no codes, no PIN, no keys and no IP addresses.
2. On GitHub: **[Issues → New issue](../../issues/new/choose)** → **🐞 Bug** → fill in the form (version, remote,
   firmware, iPhone/home hub, what you did, what you expected, what happened, how often) → drag the diagnostics file
   into the form → **Submit**.
3. Ideas: form **💡 Idea**. Questions: [forum](https://unfolded.community/t/6349).

## Development

Architecture, HomeKit mapping, build, tests and CI: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). Run the tests with
`npm ci --ignore-scripts && npm test` (fake remote, no real devices needed).


## License

MIT – see [LICENSE](LICENSE). Third-party libraries: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
Apple, Apple Home, HomeKit and Siri are trademarks of Apple Inc.

---

<a name="deutsch"></a>
## Deutsch – Kurzanleitung

Die **Home Bridge for Remote 3** bringt deine Unfolded-Circle-Remote in **Apple Home** – als Integration direkt auf der Remote,
ohne Homebridge, ohne zusätzlichen Rechner, ohne Cloud.

- **Aktivitäten, Makros, Schalter** der Remote in Apple Home und bei Siri („Hey Siri, schalte Blu-ray ein“).
- **Eigene Home-Schalter** (bis 100) für Remote-Tasten → Automationen in der Home-App (Lampe, Szene, Rollläden …).
- **Aktionen** pro Schalter (Makro oder Aktivität starten), **„Folgt Aktivität“**, **Taster** für Szenen.
- **Optional Swisscom blue TV** (wird erkannt): Tasten *Werbung beginnt/vorbei*, *Pflicht-Werbung beginnt*,
  *Blue TV Pause*, *Film läuft*, Sensoren *Werbung läuft*, *Blue TV pausiert* – z. B. **Pause → Flurlicht an**.

**Installation:** Paket aus den [Releases](../../releases) → Web-Konfigurator der Remote → *Integrationen → Hinzufügen →
Eigene installieren* → Einrichtung → **`http://<IP der Remote>:9561`** öffnen → mit dem **QR-Code** in der Home-App koppeln →
*Einstellungen* → **PIN des Web-Konfigurators** eingeben (Zahlencode, steht auf der Remote unter *Einstellungen → Web-Konfigurator*)
→ **Mit der Remote verbinden** → unter *Funktionen* auswählen, was in Apple Home erscheinen soll.

Lieber geführt? Prompt für Claude & Co. zum Kopieren: [docs/KI-HILFE.md](docs/KI-HILFE.md)

**Wichtig:** Nur einmal installieren, danach nur noch per Selbst-Update – neu hochladen löscht die Kopplung.
Die Bridge antwortet nur, wenn die Remote wach ist oder im Dock liegt. Im Tiefschlaf zeigt die Home-App „Antwortet nicht“,
und Siri kann diese Geräte nicht schalten. Tipp: Remote ins Dock legen, wenn Automationen und Siri immer gehen sollen.

Gefällt dir das Plugin? Über einen Kaffee freue ich mich: [ko-fi.com/moehrli](https://ko-fi.com/moehrli)

**Für Entwickler:** Aufbau, Bauen, Tests und automatischer Bau in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) (Englisch).


**Problem melden:**
1. **Diagnose-Datei holen:** Konfigurator öffnen (`http://<IP der Remote>:9561` – das ist dieselbe Adresse wie beim
   Web-Konfigurator der Remote, nur mit `:9561` dahinter; die Einrichtung der Home Bridge auf der Remote zeigt sie auch) → **Einstellungen** →
   **Diagnose für Fehlermeldung**. Die Datei `home-bridge-diagnose-<Datum>.json` wird heruntergeladen. Sie enthält keine
   Kopplungsdaten, keine Codes, keine PIN, keine Schlüssel und keine IP-Adressen.
2. Auf GitHub: **[Issues → New issue](../../issues/new/choose)** → **🐞 Fehler** → Formular ausfüllen → Diagnose-Datei
   ins Formular ziehen → **Submit**.
3. Ideen: Formular **💡 Idee**. Beta-Test: [Checkliste](docs/BETA-CHECKLISTE.md), Ergebnis mit **✅ Beta-Rückmeldung**.
