# Home Bridge for Remote 3 – Installation

*Uofficiel – ikke lavet af Unfolded Circle, ikke HomeKit-certificeret. Status: beta.*

Bringer aktiviteter, makroer og kontakter fra din fjernbetjening ind i **Apple Hjem** – styres med Siri, Hjem-appen og automatiseringer, begge veje. Eksempel: **pause → lyset tændes**, så vejen til toilettet er oplyst.

## Forudsætninger
- Unfolded Circle Remote 3 (testet) eller Remote Two (endnu ikke testet)
- iPhone med **Hjem-appen**; til automatiseringer en **hjemmecentral** (Apple TV eller HomePod)
- **PIN-koden til webkonfiguratoren**

## Installation
1. Hent `remote_home_bridge-v<version>-aarch64.tar.gz` under **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webkonfigurator → **Integrationer → Tilføj → Installer brugerdefineret** → vælg filen.
3. Afslut opsætningen med **Næste** – den viser parringskoden og konfiguratorens adresse. Opdateringer kommer automatisk fra GitHub (forudindstillet).

## Par med Apple Hjem (én gang)
1. Åbn **konfiguratoren**: `http://<IP på din fjernbetjening>:9561` (skriv `http://`).
2. iPhone: Hjem-appen → **+ → Tilføj tilbehør** → scan **QR-koden** i konfiguratoren.
3. „Ikke-certificeret tilbehør" → **Tilføj alligevel** → vælg rum → Udført.

## Vælg funktioner
Konfigurator → **Indstillinger** → indtast **Webkonfiguratorens PIN** (talkode, vises på fjernbetjeningen under Indstillinger → Webkonfigurator) → **Forbind med fjernbetjeningen** (én gang, PIN gemmes ikke). Sæt derefter flueben ved aktiviteter, makroer og kontakter under **Funktioner** → **Gem**. Egne kontakter til knapperne opretter du under **Kontakter**.

## Opdateringer
Konfigurator → **Indstillinger** → **Installer opdatering** (eller på fjernbetjeningen: integration → start opsætning → flueben "Installer opdatering nu"). **Upload aldrig igen** – så går parringen med Apple Hjem tabt.

## Rapportér et problem
Konfigurator → **Indstillinger** → gem **Diagnose til fejlrapport** (uden parringsdata, kode, PIN, nøgle eller IP-adresser), opret et issue på GitHub og vedhæft filen.
