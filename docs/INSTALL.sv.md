# Home Bridge for Remote 3 – Installation

*Inofficiell – inte gjord av Unfolded Circle, inte HomeKit-certifierad. Status: beta.*

> ℹ️ **Beroende på firmware kan menyer och knappar heta lite annorlunda eller saknas.** Kontrollerat med firmware 2.8.4 och nyare. Känt: krysset "Update installed integration" finns först från 2.9.3; på smala skärmar är "+ Add new" bara "+". Hittar du inte ett namn? Kolla firmware (webbkonfiguratorn → **Settings → General → Software update**) och ange den i issuet.

Tar in aktiviteter, makron och brytare från din fjärrkontroll i **Apple Hem** – styrbara med Siri, Hem-appen och automatiseringar, åt båda håll. Exempel: **paus → lampan tänds**, så vägen till toaletten är upplyst.

## Krav
- Unfolded Circle Remote 3 (testad) eller Remote Two (inte testad ännu)
- iPhone med **Hem-appen**; för automatiseringar en **hemhubb** (Apple TV eller HomePod)
- **PIN-koden till webbkonfiguratorn**

## Installation
1. Ladda ner `remote_home_bridge-v<version>-aarch64.tar.gz` under **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webbkonfiguratorn (visas på engelska) → **Integrations → + Add new → Install custom** → välj filen.
3. Slutför inställningen med **Nästa** – den visar parkopplingskoden och adressen till Home Bridge-inställningssidan.

## Para med Apple Hem (en gång)
1. iPhone: Hem-appen → **+ → Lägg till tillbehör** → skanna **QR-koden**. Den visas i inställningen på fjärrkontrollen och på **Home Bridge-inställningssidan** (`http://<IP till din fjärrkontroll>:9561` – samma adress som fjärrkontrollens webbkonfigurator, med `:9561`) under **Parkoppling**.
2. "Ej certifierat tillbehör" → **Lägg till ändå** → välj ett rum → Klar.

## Välj funktioner
Home Bridge-inställningssidan → **Inställningar** → ange **Webbkonfiguratorns PIN** (sifferkod, visas på fjärrkontrollen under Inställningar → Webbkonfigurator) → **Anslut till fjärrkontrollen** (en gång, PIN sparas inte). Kryssa sedan i aktiviteter, makron och brytare under **Funktioner** → **Spara allt**. Egna brytare för knapparna skapar du under **Brytare**.

## Uppdateringar
**Fjärrkontrollens firmware 2.9.3 eller nyare** (just nu betafirmware – webbkonfiguratorn, på engelska → **Settings → General → Software update → Beta updates**): webbkonfiguratorn (visas på engelska) → **Integrations → + Add new → Install custom** → välj det nya paketet → kryssa i **"Update installed integration"**. Inställningar och parkoppling behålls.

**Äldre firmware** (utan detta kryss): uppdatera antingen först fjärrkontrollens firmware, **eller** ta bort integrationen och installera den igen. Då måste du ställa in allt igen: ta bort bryggan i Hem-appen (brygga → inställningar → Ta bort brygga), parkoppla igen med QR-koden, välj brytare och funktioner igen på inställningssidan och skapa automationerna i Hem-appen igen.

Automatiska uppdateringar kommer när projektet blir offentligt.

## Rapportera ett problem
Home Bridge-inställningssidan → **Inställningar** → spara **Diagnostik för felrapport** (utan parkopplingsdata, kod, PIN, nyckel eller IP-adresser), öppna ett issue på GitHub och bifoga filen.
