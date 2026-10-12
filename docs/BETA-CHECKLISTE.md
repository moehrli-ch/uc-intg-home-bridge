# Beta-Checkliste – Home Bridge for Remote 3

Danke, dass du testest! Das dauert etwa **10 Minuten**. Geh die Punkte der Reihe nach durch und hake ab, was
geklappt hat. Am Schluss meldest du das Ergebnis auf GitHub (Abschnitt **„Ergebnis melden“** unten).

**Das brauchst du vorher:**
- Die Home Bridge ist installiert ([Anleitung](INSTALL.de.md)).
- Dein iPhone mit der **Home-App**.
- Die **PIN des Web-Konfigurators** der Remote. Das ist ein Zahlencode, er steht auf der Remote unter
  **Einstellungen → Web-Konfigurator**. Den tippst du selbst ein, du musst ihn niemandem schicken.

## Checkliste

1. ☐ **Einrichtung:** Auf der Remote zeigt die Einrichtung der Home Bridge einen **Kopplungscode** (z. B. `123-45-678`)
   und die Adresse der **Einstellungsseite der Home Bridge** (`http://<IP der Remote>:9561`).
2. ☐ **Einstellungsseite öffnen:** Im Browser (Computer oder Handy) die Adresse aus Punkt 1 eintippen, mit `http://` und
   `:9561`. Du siehst die Seite „Home Bridge – Einstellungen“. Sie ist nicht im Web-Konfigurator der Remote zu finden.
3. ☐ **Koppeln:** iPhone → Home-App → **+** → **Gerät hinzufügen** → den **QR-Code** scannen (steht in der Einrichtung auf der Remote und auf der Einstellungsseite unter **Kopplung**) →
   „Trotzdem hinzufügen“ bestätigen. Danach steht auf der Einstellungsseite „Gekoppelt mit Apple Home“.
4. ☐ **Mit der Remote verbinden** (nur nötig, wenn dort nicht schon „Remote: verbunden ✓“ steht – z. B. weil du die PIN
   schon bei der Einrichtung eingegeben hast): Konfigurator → **Einstellungen** → **Verbindung zur Remote** → PIN des Web-Konfigurators eintippen →
   **Mit der Remote verbinden**. Danach steht dort „Remote: verbunden ✓“.
5. ☐ **Aktivität:** Einstellungsseite → **Funktionen** → eine Aktivität anhaken (z. B. „Fernsehen“) → **Alles speichern**.
   In der Home-App einschalten → die Aktivität startet auf der Remote. Auf der Remote ausschalten → in der Home-App
   geht der Schalter nach ein paar Sekunden auch aus.
6. ☐ **Makro mit Siri:** Ein Makro anhaken und speichern. Dann „Hey Siri, schalte *Name des Makros* ein“ → das Makro
   läuft auf der Remote.
7. ☐ **Remote-Taste → Lampe:** Einstellungsseite → **Schalter** → einen Home-Schalter anlegen (z. B. „Lampe TV“). Auf der
   Remote den Schalter auf eine Taste legen. In der Home-App eine Automation: *Ein Gerät wird gesteuert* → „Lampe TV“
   geht an → deine Lampe an. Taste auf der Remote drücken → die Lampe geht an.
8. ☐ **Nur mit Swisscom blue TV (TV-Box Plus):** Bei Werbung meldet Apple Home *Werbung beginnt*, beim Pausieren
   *Blue TV Pause*. Der Schalter „Blue TV“ in der Home-App pausiert und startet die Wiedergabe. Am TV darf dabei
   **keine** Frage „USB-Debugging zulassen?“ erscheinen.
9. ☐ **Update:** Neue Version hochladen mit Häkchen **„Installierte Integration aktualisieren“** (Firmware ab 2.9.3).
   Danach ist die Home Bridge weiter gekoppelt, die Geräte in der Home-App reagieren.
10. ☐ **Ruhemodus:** Remote 15 Minuten unberührt ausserhalb des Docks liegen lassen. In der Home-App zeigen die
    Geräte dann „Antwortet nicht“ – das ist normal. Remote in die Hand nehmen → nach kurzer Zeit reagieren sie wieder.

**Wichtig:** Eine neue Version (Remote-Firmware ab 2.9.3, zurzeit Beta-Firmware) gleich hochladen wie bei der Installation und **„Installierte Integration aktualisieren“** ankreuzen – Einstellungen und Kopplung bleiben. Ältere Firmware: zuerst die Remote aktualisieren oder die Integration löschen und neu installieren (dann in der Home-App neu koppeln, Schalter und Funktionen neu wählen).

## Wenn etwas nicht klappt

1. **Diagnose-Datei holen:** Einstellungsseite (Adresse aus Punkt 1) → **Einstellungen** → **Diagnose für Fehlermeldung**. Die Datei
   `home-bridge-diagnose-<Datum>.json` wird heruntergeladen. Sie enthält keine Kopplungsdaten, keine Codes, keine PIN,
   keine Schlüssel und keine IP-Adressen.
2. Auf GitHub → **Issues** → **New issue** → **🐞 Fehler / Bug** wählen → Formular ausfüllen → Diagnose-Datei ins
   Feld ziehen → **Submit**.

## Ergebnis melden

Auf GitHub → **Issues** → **New issue** → **✅ Beta-Rückmeldung** → die Punkte anhaken, die geklappt haben, und kurz
schreiben, was unklar war. Ideen gehen über **💡 Idee**.

---

# Beta checklist (English, short)

Takes about 10 minutes. You need: the Home Bridge installed, an iPhone with the Home app and the **web configurator
PIN** of the remote (*Settings → Web configurator*).

1. ☐ Setup on the remote shows the pairing code and the address of the Home Bridge settings page (`http://<remote IP>:9561`).
2. ☐ The Home Bridge settings page opens in a browser (it is not part of the remote's web configurator).
3. ☐ Paired with the QR code (setup on the remote, or settings page tab **Pairing**) (Home app → + → Add Accessory → Add anyway).
4. ☐ Settings → web configurator PIN → **Connect to the remote** → "Remote: connected ✓" (skip if it already says connected).
5. ☐ An activity under **Functions** turns on/off from the Home app; turning it off on the remote updates the Home app.
6. ☐ A macro runs with Siri.
7. ☐ A home switch on a remote button switches a lamp through a Home automation.
8. ☐ (blue TV only) *Ad starts* / *Pause starts* events; the "Blue TV" switch pauses/plays; **no** "Allow USB debugging?" on the TV.
9. ☐ Uploading a new version with "Update installed integration" (firmware 2.9.3+) keeps the pairing.
10. ☐ Remote left untouched out of the dock for 15 min: Home app shows "No response" (normal); works again after picking it up.

New version: upload it with **"Update installed integration"** ticked (remote firmware 2.9.3+, currently beta) – settings and pairing stay. Older firmware: update the remote first, or delete and reinstall (then pair again and choose switches/functions again). Problems: settings page → Settings → **Diagnostics for bug
report** → GitHub → New issue → **🐞 Bug**. Results: **✅ Beta feedback**.
