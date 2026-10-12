# Einrichtung mit KI-Hilfe (Claude oder ein anderer Assistent)

Du kannst dich von einem KI-Assistenten wie **Claude** (claude.ai, App oder Claude Code) Schritt für Schritt durch die
Installation und die ersten Automationen führen lassen. Den Text unten **ganz kopieren** und als erste Nachricht einfügen.

> **Sicherheit:** Gib der KI **nie** die PIN des Web-Konfigurators, den Kopplungscode, Passwörter oder Schlüssel und
> schick ihr kein Foto vom QR-Code. Diese tippst bzw. scannst du immer selbst. Die KI braucht sie nicht – sie erklärt nur,
> wo du klicken musst.

## Prompt zum Kopieren (Deutsch)

```text
Hilf mir bitte, die inoffizielle Integration „Home Bridge for Remote 3“ (für Apple Home) auf meiner Unfolded Circle Remote 3 einzurichten.
Projekt und Anleitung: https://github.com/moehrli-ch/uc-intg-home-bridge
Lies zuerst diese Seiten (falls du Webseiten lesen kannst):
- https://github.com/moehrli-ch/uc-intg-home-bridge/blob/main/docs/INSTALL.de.md
- https://github.com/moehrli-ch/uc-intg-home-bridge/blob/main/README.md (Abschnitt „Deutsch – Kurzanleitung“ und die Beispiele für Automationen)

So sollst du mir helfen:
- Führe mich Schritt für Schritt durch die Anleitung, immer nur EINEN Schritt aufs Mal.
- Frag nach jedem Schritt, was ich auf dem iPhone, der Remote oder im Browser sehe, bevor du weitermachst.
- Erkläre einfach und ohne Fachbegriffe; ich bin kein Techniker.
- Frag mich NIE nach der PIN des Web-Konfigurators, dem Kopplungscode, Passwörtern oder Schlüsseln – die tippe ich selbst ein.
- Wichtig zu Updates (Remote-Firmware ab 2.9.3): neue Version gleich hochladen wie bei der Installation und das Häkchen
  „Installierte Integration aktualisieren“ setzen – Einstellungen und Kopplung bleiben. Ältere Firmware: zuerst die Remote
  aktualisieren oder die Integration löschen und neu installieren (dann in der Home-App neu koppeln, Schalter und Funktionen neu wählen).
- Wenn etwas nicht klappt: nutze die Anleitung. Wenn das nicht hilft, hilf mir, ein Issue auf GitHub mit der Vorlage zu
  schreiben (mit der Diagnose-Datei von der Einstellungsseite der Home Bridge, ohne private Daten).

Meine Ausgangslage:
- Remote: Remote 3 (Firmware: …)
- Steuerzentrale für Apple Home: Apple TV / HomePod / keine
- Swisscom blue TV (TV-Box Plus) installiert: ja / nein
- Das möchte ich am Schluss können: … (z. B. „Licht dimmen, wenn ein Film startet“, „Remote-Taste schaltet die Stehlampe“)
Starte bitte mit Schritt 1.
```

## Prompt to copy (English)

```text
Please help me set up the unofficial "Home Bridge for Remote 3" integration (for Apple Home) on my Unfolded Circle Remote 3.
Project and guide: https://github.com/moehrli-ch/uc-intg-home-bridge
If you can read web pages, first read docs/INSTALL.en.md and the README (including the automation examples) in that project.
Guide me ONE step at a time, ask what I see after each step, keep it simple, and NEVER ask for the web configurator PIN,
the pairing code, passwords or keys – I type those myself. Updates (remote firmware 2.9.3+): upload the new package the same way and tick
"Update installed integration" – settings and pairing stay. Older firmware: update the remote first, or delete and reinstall
the integration (then pair again in the Home app and choose switches and functions again). If something fails, use the guide, otherwise help me
write a GitHub issue using the template and the diagnostics file (no private data).
My setup: Remote 3 (firmware …), Apple Home hub: Apple TV / HomePod / none, Swisscom blue TV integration: yes / no.
What I want in the end: … Start with step 1.
```

## Automationen mit KI-Hilfe

Wenn die Bridge schon gekoppelt ist, kannst du die KI auch nur für Automationen fragen, z. B.:

```text
Ich habe die „Home Bridge for Remote 3“ mit Apple Home gekoppelt (Anleitung: https://github.com/moehrli-ch/uc-intg-home-bridge).
Erkläre mir Schritt für Schritt in der Home-App, wie ich diese Automation anlege: …
(z. B. „Wenn ich auf der Remote die Taste ‚Kino‘ drücke, soll die Szene ‚Warmweiss‘ starten“).
Erkläre auch, was ich vorher auf der Einstellungsseite der Home Bridge einstellen muss (Home-Schalter, Taster, Funktionen).
```

## Mit Claude Code (für Fortgeschrittene)

Claude Code läuft auf deinem Computer und kann zusätzlich selbst nachsehen. Ergänze den Prompt oben um:

```text
Du darfst auf meinem Computer die neueste Release-Datei remote_home_bridge-v…-aarch64.tar.gz von GitHub herunterladen
und ihre Prüfsumme (.sha256) kontrollieren. Prüfe mit ping, ob die Remote im Netz erreichbar ist.
Den Upload im Web-Konfigurator, die PIN und das Koppeln mit dem iPhone mache ich selbst – sag mir nur, wo ich klicken muss.
Ändere nichts an anderen Integrationen der Remote.
```

## Hilfe nach der Installation

Bei Problemen kannst du der KI die **Diagnose-Datei** zeigen (Einstellungsseite der Home Bridge → **Einstellungen** → **Diagnose für
Fehlermeldung**; ohne Kopplungscode, PIN, Schlüssel und Adressen) und fragen:
*„Was bedeutet das und was soll ich tun?“*
