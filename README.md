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
- **Actions per switch:** when a home switch is turned on/off (by Apple Home, Siri, the remote or the settings page) start a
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
- Updates keep the pairing: upload with "Update installed integration" (firmware 2.9.3+) or self-update from GitHub releases (incl. beta pre-releases). Diagnostics file for bug reports.

## Requirements

- Unfolded Circle **Remote 3** (tested, firmware 2.8.x) or **Remote Two** (should work, not tested yet)
- Apple Home with a **home hub** (Apple TV or HomePod) – needed for automations
- The **web configurator PIN** of the remote (number code, shown on the remote under *Settings → Web configurator*;
  it is only used once and not stored)

## Installation

You work in **three places** – each step says where:
- 🟦 **UC web configurator** – the normal web page of your remote (`http://<IP of your remote>`)
- 🟩 **Home Bridge settings page** – the page of this plugin: the **same address with `:9561`** (`http://<IP of your remote>:9561`).
  It is *not* inside the UC web configurator.
- 📱 **Home app** on your iPhone

1. Download `remote_home_bridge-v<version>-aarch64.tar.gz` from the [Releases](../../releases).
2. 🟦 **Integrations → + Add new → Install custom** → choose the file → the setup opens.
3. 🟦 Setup: it shows the bridge name, the **pairing code** and the address of the Home Bridge settings page. Optional: enter the
   **web configurator PIN** (number code, shown on the remote under *Settings → Web configurator*) – then the plugin
   connects to the remote right away. Click *Next* and pick the entities you want on the remote.
4. 📱 **Pair:** Home app → **+ → Add Accessory** → scan the **QR code** (🟩 tab **Pairing**) – or *More options* →
   *Home Bridge for Remote …* → enter the code. Confirm *Add Anyway* (uncertified accessory).
5. 🟩 **Settings → Connection to the remote** – only if it doesn't say "connected" yet: enter the web configurator PIN →
   **Connect to the remote**. The plugin creates its own access key; you never type a key and the PIN is not stored.
6. 🟩 **Functions**: tick what should appear in Apple Home. 🟩 **Switches**: your own home switches for remote buttons.
   Then **Save all** (one save for all sections; the plugin restarts once).

Prefer to be guided? Prompt to copy for Claude & co.: [docs/KI-HILFE.md](docs/KI-HILFE.md#prompt-to-copy-english)

> ⚠️ **New version – remote firmware 2.9.3 or newer** (currently beta firmware): upload the new package the same way and
> tick **"Update installed integration"** – settings and pairing stay. **Older firmware:** update the remote first, **or**
> delete the integration and install it again – then remove the bridge in the Home app, pair again with the QR code and
> choose switches and functions again. Details: [docs/INSTALL.en.md](docs/INSTALL.en.md#updates).

## Examples for Apple Home automations

- **Remote button → lamp:** Home Bridge settings page: home switch *Lamp TV* → remote: put it on a button (*toggle*) →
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
- Apple Home keeps its own names: renaming a switch on the settings page later does not rename it in the Home app.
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

1. Get the **diagnostics file**: open the Home Bridge settings page (`http://<IP of your remote>:9561` – it is the same address you use for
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

**Installation** – du arbeitest an drei Orten: 🟦 **Web-Konfigurator der Remote** (die normale UC-Seite, `http://<IP der Remote>`),
🟩 **Einstellungsseite der Home Bridge** (dieselbe Adresse mit **`:9561`** – nicht im UC-Web-Konfigurator zu finden) und 📱 **Home-App**.
1. Paket aus den [Releases](../../releases) laden.
2. 🟦 *Integrationen → + Neu hinzufügen → Eigene installieren* → Datei wählen → Einrichtung. Dort stehen Bridge-Name, **Kopplungscode** und
   Konfigurator-Adresse; optional gleich die **PIN des Web-Konfigurators** eingeben (Zahlencode, steht auf der Remote unter
   *Einstellungen → Web-Konfigurator*).
3. 📱 Home-App → **+ → Gerät hinzufügen** → **QR-Code** scannen (🟩 Reiter **Kopplung**) oder Code eintippen → *Trotzdem hinzufügen*.
4. 🟩 *Einstellungen* → nur falls dort noch nicht „verbunden“ steht: PIN eingeben → **Mit der Remote verbinden**.
5. 🟩 *Funktionen* und *Schalter* einrichten → **Alles speichern**.

Lieber geführt? Prompt für Claude & Co. zum Kopieren: [docs/KI-HILFE.md](docs/KI-HILFE.md)

**Neue Version – Remote-Firmware ab 2.9.3** (zurzeit Beta-Firmware): das neue Paket gleich hochladen und **„Installierte
Integration aktualisieren“** ankreuzen – Einstellungen und Kopplung bleiben. **Ältere Firmware:** zuerst die Remote aktualisieren
**oder** die Integration löschen und neu installieren – dann in der Home-App die Bridge entfernen, mit dem QR-Code neu koppeln
und Schalter und Funktionen neu wählen. Details: [docs/INSTALL.de.md](docs/INSTALL.de.md#updates).
Die Bridge antwortet nur, wenn die Remote wach ist oder im Dock liegt. Im Tiefschlaf zeigt die Home-App „Antwortet nicht“,
und Siri kann diese Geräte nicht schalten. Tipp: Remote ins Dock legen, wenn Automationen und Siri immer gehen sollen.

Gefällt dir das Plugin? Über einen Kaffee freue ich mich: [ko-fi.com/moehrli](https://ko-fi.com/moehrli)

**Für Entwickler:** Aufbau, Bauen, Tests und automatischer Bau in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) (Englisch).


**Problem melden:**
1. **Diagnose-Datei holen:** Einstellungsseite der Home Bridge öffnen (`http://<IP der Remote>:9561` – das ist dieselbe Adresse wie beim
   Web-Konfigurator der Remote, nur mit `:9561` dahinter; die Einrichtung der Home Bridge auf der Remote zeigt sie auch) → **Einstellungen** →
   **Diagnose für Fehlermeldung**. Die Datei `home-bridge-diagnose-<Datum>.json` wird heruntergeladen. Sie enthält keine
   Kopplungsdaten, keine Codes, keine PIN, keine Schlüssel und keine IP-Adressen.
2. Auf GitHub: **[Issues → New issue](../../issues/new/choose)** → **🐞 Fehler** → Formular ausfüllen → Diagnose-Datei
   ins Formular ziehen → **Submit**.
3. Ideen: Formular **💡 Idee**. Beta-Test: [Checkliste](docs/BETA-CHECKLISTE.md), Ergebnis mit **✅ Beta-Rückmeldung**.
