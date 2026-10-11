# Home Bridge for Remote 3 – Installasjon

*Uoffisiell – ikke laget av Unfolded Circle, ikke HomeKit-sertifisert. Status: beta.*

Tar aktiviteter, makroer og brytere fra fjernkontrollen inn i **Apple Hjem** – styrbare med Siri, Hjem-appen og automasjoner, begge veier. Eksempel: **pause → lyset slås på**, så veien til toalettet er opplyst.

## Forutsetninger
- Unfolded Circle Remote 3 (testet) eller Remote Two (ikke testet ennå)
- iPhone med **Hjem-appen**; for automasjoner en **hjemsentral** (Apple TV eller HomePod)
- **PIN-koden til webkonfiguratoren**

## Installasjon
1. Last ned `remote_home_bridge-v<versjon>-aarch64.tar.gz` under **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webkonfiguratoren (vises på engelsk) → **Integrations → + Add new → Install custom** → velg filen.
3. Fullfør oppsettet med **Neste** – det viser paringskoden og adressen til innstillingssiden til Home Bridge. Oppdateringer kommer automatisk fra GitHub (forhåndsinnstilt).

## Koble til Apple Hjem (én gang)
1. iPhone: Hjem-appen → **+ → Legg til tilbehør** → skann **QR-koden**. Den vises i oppsettet på fjernkontrollen og på **innstillingssiden til Home Bridge** (`http://<IP til fjernkontrollen>:9561` – samme adresse som fjernkontrollens webkonfigurator, med `:9561`) under **Paring**.
2. "Ikke-sertifisert tilbehør" → **Legg til likevel** → velg et rom → Ferdig.

## Velg funksjoner
Innstillingssiden til Home Bridge → **Innstillinger** → skriv inn **Webkonfiguratorens PIN** (tallkode, vises på fjernkontrollen under Innstillinger → Webkonfigurator) → **Koble til fjernkontrollen** (én gang, PIN lagres ikke). Kryss deretter av aktiviteter, makroer og brytere under **Funksjoner** → **Lagre alt**. Egne brytere for knappene lager du under **Brytere**.

## Oppdateringer
Innstillingssiden til Home Bridge → **Innstillinger** → **Installer oppdatering** (eller på fjernkontrollen: integrasjon → start oppsett → kryss av "Installer oppdatering nå"). **Last aldri opp på nytt** – da går paringen med Apple Hjem tapt.

## Rapportere et problem
Innstillingssiden til Home Bridge → **Innstillinger** → lagre **Diagnose for feilrapport** (uten paringsdata, kode, PIN, nøkkel eller IP-adresser), opprett et issue på GitHub og legg ved filen.
