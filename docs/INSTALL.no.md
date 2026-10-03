# Home Bridge for Remote 3 – Installasjon

*Uoffisiell – ikke laget av Unfolded Circle, ikke HomeKit-sertifisert. Status: beta.*

Tar aktiviteter, makroer og brytere fra fjernkontrollen inn i **Apple Hjem** – styrbare med Siri, Hjem-appen og automasjoner, begge veier. Eksempel: **pause → lyset slås på**, så veien til toalettet er opplyst.

## Forutsetninger
- Unfolded Circle Remote 3 (testet) eller Remote Two (ikke testet ennå)
- iPhone med **Hjem-appen**; for automasjoner en **hjemsentral** (Apple TV eller HomePod)
- **PIN-koden til webkonfiguratoren**

## Installasjon
1. Last ned `remote_home_bridge-v<versjon>-aarch64.tar.gz` under **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webkonfiguratoren → **Integrasjoner → Legg til → Installer egendefinert** → velg filen.
3. Fullfør oppsettet med **Neste** – det viser paringskoden og konfiguratorens adresse. Oppdateringer kommer automatisk fra GitHub (forhåndsinnstilt).

## Koble til Apple Hjem (én gang)
1. Åpne **konfiguratoren**: `http://<IP til fjernkontrollen>:9561` (skriv `http://`).
2. iPhone: Hjem-appen → **+ → Legg til tilbehør** → skann **QR-koden** i konfiguratoren.
3. «Ikke-sertifisert tilbehør» → **Legg til likevel** → velg rom → Ferdig.

## Velg funksjoner
Konfigurator → **Innstillinger** → skriv inn **Webkonfiguratorens PIN** (tallkode, vises på fjernkontrollen under Innstillinger → Webkonfigurator) → **Koble til fjernkontrollen** (én gang, PIN lagres ikke). Kryss deretter av aktiviteter, makroer og brytere under **Funksjoner** → **Lagre**. Egne brytere for knappene lager du under **Brytere**.

## Oppdateringer
Konfigurator → **Innstillinger** → **Installer oppdatering** (eller på fjernkontrollen: integrasjon → start oppsett → kryss av "Installer oppdatering nå"). **Last aldri opp på nytt** – da går paringen med Apple Hjem tapt.

## Rapportere et problem
Konfigurator → **Innstillinger** → lagre **Diagnose for feilrapport** (uten paringsdata, kode, PIN, nøkkel eller IP-adresser), opprett et issue på GitHub og legg ved filen.
