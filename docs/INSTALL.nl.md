# Home Bridge for Remote 3 – Installatie

*Onofficieel – niet gemaakt door Unfolded Circle, niet HomeKit-gecertificeerd. Status: bèta.*

Brengt activiteiten, macro's en schakelaars van je afstandsbediening naar **Apple Woning** – te bedienen met Siri, de Woning-app en automatiseringen, in beide richtingen. Voorbeeld: **pauze → licht aan**, zodat de weg naar het toilet verlicht is.

## Vereisten
- Unfolded Circle Remote 3 (getest) of Remote Two (nog niet getest)
- iPhone met de **Woning-app**; voor automatiseringen een **woninghub** (Apple TV of HomePod)
- De **pincode van de webconfigurator**

## Installatie
1. Download `remote_home_bridge-v<versie>-aarch64.tar.gz` bij **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webconfigurator → **Integraties → + Nieuw toevoegen → Installeer eigen** → kies het bestand.
3. De instelling afronden met **Volgende** – die toont de koppelcode en het adres van de instellingenpagina van Home Bridge. Updates komen automatisch van GitHub (vooraf ingesteld).

## Koppelen met Apple Woning (eenmalig)
1. iPhone: Woning-app → **+ → Accessoire toevoegen** → scan de **QR-code**. Die staat in de instelling op de remote en op de **instellingenpagina van Home Bridge** (`http://<IP van je afstandsbediening>:9561` – hetzelfde adres als de webconfigurator van de remote, met `:9561`) onder **Koppeling**.
2. 'Niet-gecertificeerd accessoire' → **Toch toevoegen** → kies een ruimte → Gereed.

## Functies kiezen
Instellingenpagina van Home Bridge → **Instellingen** → **Pincode van de webconfigurator** (cijfercode, op de remote onder Instellingen → Webconfigurator) invoeren → **Verbinden met de remote** (eenmalig, de pincode wordt niet opgeslagen). Daarna onder **Functies** activiteiten, macro's en schakelaars aanvinken → **Alles opslaan**. Eigen schakelaars voor de knoppen maak je onder **Schakelaars**.

## Updates
Instellingenpagina van Home Bridge → **Instellingen** → **Update installeren** (of op de remote: integratie → instelling starten → 'Update nu installeren' aanvinken). **Nooit opnieuw uploaden** – dan gaat de koppeling met Apple Woning verloren.

## Probleem melden
Instellingenpagina van Home Bridge → **Instellingen** → **Diagnose voor foutmelding** opslaan (zonder koppelgegevens, code, pincode, sleutel of IP-adressen), op GitHub een issue openen en het bestand bijvoegen.
