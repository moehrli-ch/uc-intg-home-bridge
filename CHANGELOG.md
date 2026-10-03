# Changelog

## 0.9.0 – 2026-10-03 (first beta)
- HomeKit bridge on the remote (hap-nodejs): pairing with QR code or code, pairing survives updates
- Remote functions in Apple Home and Siri: activities (with state), macros, switches and buttons of all integrations,
  TV guide of players with a guide
- Own home switches (up to 100) with fixed numbers: on remote buttons/pages, actions on on/off (macro, activity),
  "follows activity", push button mode for scenes
- Optional Swisscom blue TV (auto-detected): ad / mandatory ad / pause / play events and sensors, play/pause switch,
  box keys
- Live updates from the remote (WebSocket) instead of polling
- Web configurator (port 9561) with optional access code, 12 languages
- Self-update from GitHub releases incl. pre-releases, diagnostics file without secrets or addresses
