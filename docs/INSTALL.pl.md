# Home Bridge for Remote 3 – instalacja

*Nieoficjalne – nie jest produktem Unfolded Circle, bez certyfikatu HomeKit. Status: beta.*

Przenosi aktywności, makra i przełączniki pilota do **Apple Dom** – sterowanie przez Siri, aplikację Dom i automatyzacje, w obie strony. Przykład: **pauza → włącza się światło**, żeby droga do toalety była oświetlona.

## Wymagania
- Unfolded Circle Remote 3 (przetestowany) lub Remote Two (jeszcze nietestowany)
- iPhone z aplikacją **Dom**; do automatyzacji **centrum domowe** (Apple TV lub HomePod)
- **PIN konfiguratora webowego** pilota

## Instalacja
1. Pobierz `remote_home_bridge-v<wersja>-aarch64.tar.gz` z **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Konfigurator webowy (wyświetla się po angielsku) → **Integrations → + Add new → Install custom** → wybierz plik.
3. Zakończ konfigurację przyciskiem **Dalej** – pokaże kod parowania i adres strony ustawień Home Bridge. Aktualizacje przychodzą automatycznie z GitHuba (ustawione domyślnie).

## Parowanie z Apple Dom (jednorazowo)
1. iPhone: aplikacja Dom → **+ → Dodaj akcesorium** → zeskanuj **kod QR**. Jest widoczny w konfiguracji na pilocie i na **stronie ustawień Home Bridge** (`http://<IP pilota>:9561` – ten sam adres co konfigurator webowy pilota, z `:9561`) w sekcji **Parowanie**.
2. „Akcesorium bez certyfikatu” → **Dodaj mimo to** → wybierz pomieszczenie → Gotowe.

## Wybór funkcji
Strona ustawień Home Bridge → **Ustawienia** → wpisz **PIN konfiguratora webowego** (kod cyfrowy, na pilocie w Ustawienia → Konfigurator webowy) → **Połącz z pilotem** (jednorazowo, PIN nie jest zapisywany). Następnie zaznacz aktywności, makra i przełączniki w **Funkcje** → **Zapisz wszystko**. Własne przełączniki dla przycisków tworzysz w **Przełączniki**.

## Aktualizacje
Strona ustawień Home Bridge → **Ustawienia** → **Zainstaluj aktualizację** (albo na pilocie: integracja → uruchom konfigurację → zaznacz „Zainstaluj aktualizację”). **Nigdy nie wgrywaj ponownie** – inaczej parowanie z Apple Dom zostanie utracone.

## Zgłaszanie problemu
Strona ustawień Home Bridge → **Ustawienia** → zapisz **Diagnostyka do zgłoszenia błędu** (bez danych parowania, kodu, PIN-u, klucza i adresów IP), utwórz zgłoszenie (issue) na GitHubie i dołącz plik.
