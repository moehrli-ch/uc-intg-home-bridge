# Home Bridge for Remote 3 – Installation

*Inoffiziell – nicht von Unfolded Circle, nicht HomeKit-zertifiziert. Status: Beta.*

Bringt Aktivitäten, Makros und Schalter deiner Remote in **Apple Home** – steuerbar mit Siri, der Home-App und Automationen, in beide Richtungen. Beispiel: **Pause gedrückt → Licht an**, damit der Weg zum WC hell ist.

## Voraussetzungen
- Unfolded Circle Remote 3 (getestet) oder Remote Two (noch nicht getestet)
- iPhone mit der **Home-App**, für Automationen eine **Steuerzentrale** (Apple TV oder HomePod)
- Die **PIN des Web-Konfigurators** der Remote

## Installation
1. Datei `remote_home_bridge-v<Version>-aarch64.tar.gz` unter **Releases** herunterladen: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Web-Konfigurator der Remote → **Integrationen → Hinzufügen → Eigene installieren** → Datei wählen.
3. Einrichtung mit **Weiter** abschliessen – sie zeigt den Kopplungscode und die Adresse des Konfigurators. Updates kommen automatisch von GitHub (voreingestellt).

## Koppeln mit Apple Home (einmalig)
1. Den **Konfigurator** öffnen: `http://<IP deiner Remote>:9561` (mit `http://` eintippen).
2. iPhone: Home-App → **+ → Gerät hinzufügen** → **QR-Code** im Konfigurator scannen.
3. Hinweis „nicht zertifiziert“ → **Trotzdem hinzufügen** → Raum wählen → Fertig.

## Funktionen wählen
Konfigurator → **Einstellungen** → **PIN des Web-Konfigurators** (Zahlencode, steht auf der Remote unter Einstellungen → Web-Konfigurator) eingeben → **Mit der Remote verbinden** (einmal, die PIN wird nicht gespeichert). Dann unter **Funktionen** Aktivitäten, Makros und Schalter ankreuzen → **Speichern**. Eigene Home-Schalter für Remote-Tasten legst du unter **Schalter** an.

## Updates
Konfigurator → **Einstellungen** → **Update installieren** (oder auf der Remote: Integration → Setup starten → Häkchen „Update jetzt installieren“). **Nie neu hochladen** – sonst geht die Kopplung mit Apple Home verloren.

## Problem melden
Konfigurator → **Einstellungen** → **Diagnose für Fehlermeldung** speichern (ohne Kopplungsdaten, Code, PIN, Schlüssel und IP-Adressen), auf GitHub ein Issue eröffnen und die Datei anhängen.
