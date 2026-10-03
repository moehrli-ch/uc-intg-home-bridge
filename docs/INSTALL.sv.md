# Home Bridge for Remote 3 – Installation

*Inofficiell – inte gjord av Unfolded Circle, inte HomeKit-certifierad. Status: beta.*

Tar in aktiviteter, makron och brytare från din fjärrkontroll i **Apple Hem** – styrbara med Siri, Hem-appen och automatiseringar, åt båda håll. Exempel: **paus → lampan tänds**, så vägen till toaletten är upplyst.

## Krav
- Unfolded Circle Remote 3 (testad) eller Remote Two (inte testad ännu)
- iPhone med **Hem-appen**; för automatiseringar en **hemhubb** (Apple TV eller HomePod)
- **PIN-koden till webbkonfiguratorn**

## Installation
1. Ladda ner `remote_home_bridge-v<version>-aarch64.tar.gz` under **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webbkonfiguratorn → **Integrationer → Lägg till → Installera anpassad** → välj filen.
3. Slutför inställningen med **Nästa** – den visar parkopplingskoden och konfiguratorns adress. Uppdateringar kommer automatiskt från GitHub (förinställt).

## Para med Apple Hem (en gång)
1. Öppna **konfiguratorn**: `http://<IP till din fjärrkontroll>:9561` (skriv `http://`).
2. iPhone: Hem-appen → **+ → Lägg till tillbehör** → skanna **QR-koden** i konfiguratorn.
3. ”Ej certifierat tillbehör” → **Lägg till ändå** → välj rum → Klar.

## Välj funktioner
Konfigurator → **Inställningar** → ange **Webbkonfiguratorns PIN** (sifferkod, visas på fjärrkontrollen under Inställningar → Webbkonfigurator) → **Anslut till fjärrkontrollen** (en gång, PIN sparas inte). Kryssa sedan i aktiviteter, makron och brytare under **Funktioner** → **Spara**. Egna brytare för knapparna skapar du under **Brytare**.

## Uppdateringar
Konfigurator → **Inställningar** → **Installera uppdatering** (eller på fjärrkontrollen: integration → starta inställning → kryssa i "Installera uppdateringen nu"). **Ladda aldrig upp igen** – då förloras parkopplingen med Apple Hem.

## Rapportera ett problem
Konfigurator → **Inställningar** → spara **Diagnostik för felrapport** (utan parkopplingsdata, kod, PIN, nyckel eller IP-adresser), öppna ett issue på GitHub och bifoga filen.
