# Development – Home Bridge for Remote 3

Technical notes for contributors. User guides are in [INSTALL.en.md](INSTALL.en.md) and the [README](../README.md).

## Overview

```
┌──────────────┐  WebSocket + REST  ┌──────────────────────────────┐  HomeKit (HAP, port 51826)  ┌──────────────────────┐
│  Remote 3 /  │ ◄────────────────► │  Home Bridge (integration)   │ ◄─────────────────────────► │ Apple TV / HomePod / │
│  Remote Two  │  core API          │  hap-nodejs bridge           │  mDNS (ciao)                │ iPhone (Home, Siri)  │
│  (core)      │ ◄────────────────► │  integration API (port 9560) │                             └──────────────────────┘
└──────────────┘  integration API   └──────────────────────────────┘
                                         │ HTTP port 9561
                                         ▼
                                   web configurator (browser)
```

The integration runs **on the remote** as a custom integration (Node.js, aarch64). It is a HomeKit **bridge**: Apple Home
pairs once and then sees every accessory behind it. No Homebridge, no extra computer, no cloud.

## Files

| Path | Purpose |
|---|---|
| `driver.js` | Loader. Starts the newest self-updated version from the config folder, otherwise the bundled one; falls back after 2 failed starts. Never replaced by updates. |
| `app.js` | Main program: bridge and accessories, remote entities, actions, setup flow, configurator HTTP API, log. |
| `src/supervisor.js` | Runs the program as a child process; exit code 75 = restart (after update or settings change). |
| `src/updater.js` | Self-update: GitHub releases (incl. pre-releases, highest version wins) or a folder with `latest.json`; verifies SHA-256, unpacks to `updates/<version>/`. |
| `src/remoteapi.js` | Remote core API: creates an API key from the web configurator PIN (PIN is not stored), lists entities, activities, macros, sends commands, reads the remote language. |
| `src/live.js` | WebSocket to the remote core (`entity_change` events) – live state instead of polling. Subscribes only to `entity_activity`, `entity_switch` and, with blue TV, `entity_media_player` (never `all`); other entities are dropped before parsing. |
| `src/i18n.js` | All texts in 12 languages (configurator, setup, accessory names). |
| `src/stromsparen.js` | Shared power-saving module (version 1.1, kept identical across the author's integrations): detects "display dark" and deep sleep, self-measurement at `/energie.json`. |
| `src/adb.js` | Fallback for box keys. Normally keys go through the TV-Box Plus integration (`POST 127.0.0.1:9556/taste`, 0.5.55+) and its existing box connection, so the TV never asks to allow USB debugging for the bridge. Only if TV-Box Plus is missing or too old does the bridge connect itself (one connection at a time). |
| `web/test.html`, `web/login.html` | Web configurator (single page) and login page for the optional access code. |
| `build.sh` | Builds the package (see below). |
| `update-server.js` | Development only: serves packages from `dist/` to a test remote on the local network. |
| `test/` | Tests with a fake remote (see below). |

Configuration and pairing data live in the integration's config folder on the remote (`UC_CONFIG_HOME`):
`applehome-test.json` (settings; the file name is kept from the prototype so updates keep existing installs) and `hap/`
(HomeKit pairing). Neither is ever part of the package or the repository.

## How remote functions map to Apple Home

| Remote | Apple Home | Notes |
|---|---|---|
| Home switch 1–100 (own entities) | Switch | Fixed number `n` → fixed UUID (`home<n>`), so automations survive renames. Optional actions on on/off, "follows activity", push-button mode (turns off after 1 s) for scenes. |
| Switch entity of any integration | Switch with state | State from the live connection. |
| Activity | Switch with state | `activity.on` / `activity.off`. |
| Button entity, macro | Switch acting as push button | Turns itself off after 1 s. |
| Media player with guide | Push button "TV guide (…)" | `media_player.guide`. |
| Swisscom blue TV (if the TV-Box Plus integration is installed) | Play switch, event buttons (ad starts/ends, mandatory ad, pause, play), occupancy sensors (ad running, paused, movie playing) | Ad state from the player's attributes; "movie playing" from the TV-Box Plus endpoint `http://127.0.0.1:9556/now` (`film`, `kind`). |

Accessory UUIDs come only from a stable key (`fn:<entity_id>`, `home<n>`, …), never from the name or language.

**Names:** the name in the remote's language is used (`de` also matches `de_DE`, `de_CH` …), then English, then any.
Names are cleaned for Apple Home (no emojis or symbols at start or end, max. 64 characters); duplicates get a readable
suffix ("blue TV activity"); functions without a name are called "Activity", "Macro", "Function".
**Limit:** at most 149 accessories per bridge (Apple Home allows 150 including the bridge); anything beyond is skipped
and logged.

## Build

```bash
./build.sh --public
```

Creates `dist/remote_home_bridge-v<version>-aarch64.tar.gz` and `.sha256`. **The version comes from `driver.json` and
`package.json`** – change it there, not on the command line. The script refuses to build when the two disagree, and a
version passed as an argument is only checked against them (it is never used). The script sets the public driver ID and
name, copies only runtime files and `node_modules` (no docs, types, source maps, dev dependencies – licence files are
kept), and refuses to build if a private key file would end up in the package. Install `node_modules` with runtime dependencies only before building:

```bash
npm ci --omit=dev --ignore-scripts
```

All dependencies are pure JavaScript, so a package built on any platform runs on the remote (aarch64).

## Test

```bash
npm ci --ignore-scripts
npm test
```

`test/run.js` runs the name tests (`test/namen.test.js`) and then the full test (`test/gesamttest.js`):
it starts `test/schein-remote.js` (fake remote core: REST + WebSocket on port 8799, fake TV-Box Plus `/now` on 9556)
and the integration with an empty config folder, then acts like a new user: connect to the remote → blue TV detected →
choose functions → pair like an iPhone (HAP client from `hap-controller`, dev dependency) → check events, sensors,
commands and that the diagnostics file contains no codes or keys. The test uses its own ports (18799, 19556, 19560,
19561, 51836) so it can run next to other services; they can be changed with `MOCK_PORT`, `TVBOX_PORT`,
`UC_INTEGRATION_HTTP_PORT`, `HB_WEB_PORT` and `HB_HAP_PORT`.
No real remote, iPhone or internet access is needed.

## Continuous integration

- `.github/workflows/ci.yml` – every push and pull request: `npm ci`, `npm test`.
- `.github/workflows/build.yml` – on a tag `v*`: test, build with runtime dependencies only, check that no private file
  is in the package and that the version matches the tag, attach package and `.sha256` to the (pre-)release.
  Uses only the automatic `GITHUB_TOKEN`.

## Updates

Users install the package once ("Install custom" in the web configurator). After that the integration updates itself
(configurator → Settings → *Install update*): `src/updater.js` downloads the release asset, checks the SHA-256, unpacks
it into the config folder and restarts (exit 75). From firmware 2.9.3 users can also upload a new package with "Update
installed integration" (`POST /api/intg/install?update=true`): only the program folder is replaced, the config folder
(HomeKit pairing in `hap/`) stays. The loader then starts the newer of the bundled and the self-updated version, so an
older package uploaded this way does not win against a newer one in `updates/`. Deleting the integration and
uploading again without the tick loses the pairing.

## Decisions and limits

- **Name:** "Home Bridge for Remote 3 – for Apple Home". Trademarks are only used descriptively; the project is
  unofficial and not certified by Apple or Unfolded Circle.
- **Language follows the remote** (`/api/cfg/localization`), can be set in the configurator.
- **The web configurator PIN** is only used once to create the integration's own API key ("Home Bridge for Remote 3");
  users never type a key.
- **Power saving** (setting, on by default): while the display is dark, background checks run less often; nothing is
  disconnected, also not in deep sleep (Apple Home should reach the bridge as soon as the remote runs again).
- **Sleep:** in deep sleep the whole process stops, so the bridge only answers while the remote is awake or docked. Apple
  Home shows "No Response" for its accessories in the meantime.
- **Setup pages must stay short** (0.9.27/0.9.28, from issue 4): the web configurator centers a setup page vertically.
  When the page is taller than the dialog, it sticks out at the top *and* at the bottom. The lower part can be
  scrolled to, the upper part cannot – the scroll position is already 0, so the overflow above the first field is
  simply unreachable. Half of whatever overflows is lost at the top. Rule of thumb used here: in a 538 px high
  browser window the dialog offers about 314 px, so a page should stay near that and must never put something
  essential first. The QR code field therefore carries the pairing code and a one-line how-to **below** the image,
  and the only thing that can be cut off is a field heading. Measure with
  `document.querySelector('.modal__body__step__body').getBoundingClientRect().height` against
  `.modal__body--integration-setup-screen`.
- **Remote Two:** should work, not tested yet.
- **Diagnostics file** (configurator → Settings): no pairing data, codes, PIN, API key, IP or MAC addresses.
