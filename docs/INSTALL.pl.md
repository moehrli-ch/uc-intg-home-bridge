# Home Bridge for Remote 3 – instalacja

*Nieoficjalne – nie jest produktem Unfolded Circle, bez certyfikatu HomeKit. Status: beta.*

> ℹ️ **W zależności od firmware'u menu i przyciski mogą nazywać się trochę inaczej albo ich brakować.** Sprawdzone z firmware 2.8.4 i nowszym. Znane: pole „Update installed integration” istnieje dopiero od 2.9.3; na wąskich ekranach „+ Add new” to tylko „+”. Nie możesz znaleźć nazwy? Sprawdź firmware (konfigurator webowy → **Settings → General → Software update**) i podaj go w issue.

Przenosi aktywności, makra i przełączniki pilota do **Apple Dom** – sterowanie przez Siri, aplikację Dom i automatyzacje, w obie strony. Przykład: **pauza → włącza się światło**, żeby droga do toalety była oświetlona.

## Wymagania
- Unfolded Circle Remote 3 (przetestowany) lub Remote Two (jeszcze nietestowany)
- iPhone z aplikacją **Dom**; do automatyzacji **centrum domowe** (Apple TV lub HomePod)
- **PIN konfiguratora webowego** pilota

## Instalacja
1. Pobierz `remote_home_bridge-v<wersja>-aarch64.tar.gz` z **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Konfigurator webowy (wyświetla się po angielsku) → **Integrations → + Add new → Install custom** → wybierz plik.
3. Zakończ konfigurację przyciskiem **Dalej** – pokaże kod parowania i adres strony ustawień Home Bridge.

## Parowanie z Apple Dom (jednorazowo)
1. iPhone: aplikacja Dom → **+ → Dodaj akcesorium** → zeskanuj **kod QR**. Jest widoczny w konfiguracji na pilocie i na **stronie ustawień Home Bridge** (`http://<IP pilota>:9561` – ten sam adres co konfigurator webowy pilota, z `:9561`) w sekcji **Parowanie**.
2. „Akcesorium bez certyfikatu” → **Dodaj mimo to** → wybierz pomieszczenie → Gotowe.

## Wybór funkcji
Strona ustawień Home Bridge → **Ustawienia** → wpisz **PIN konfiguratora webowego** (kod cyfrowy, na pilocie w Ustawienia → Konfigurator webowy) → **Połącz z pilotem** (jednorazowo, PIN nie jest zapisywany). Następnie zaznacz aktywności, makra i przełączniki w **Funkcje** → **Zapisz wszystko**. Własne przełączniki dla przycisków tworzysz w **Przełączniki**.

## Aktualizacje
**Firmware pilota 2.9.3 lub nowszy** (na razie firmware beta – konfigurator webowy, po angielsku → **Settings → General → Software update → Beta updates**): konfigurator webowy (wyświetla się po angielsku) → **Integrations → + Add new → Install custom** → wybierz nowy pakiet → zaznacz **„Update installed integration”**. Ustawienia i parowanie zostają.

**Starszy firmware** (bez tego pola): albo najpierw zaktualizuj firmware pilota, **albo** usuń integrację i zainstaluj ją ponownie. Wtedy trzeba wszystko ustawić od nowa: usunąć mostek w aplikacji Dom (mostek → ustawienia → Usuń mostek), sparować ponownie kodem QR, ponownie wybrać przełączniki i funkcje na stronie ustawień i utworzyć od nowa automatyzacje w aplikacji Dom.

Automatyczne aktualizacje pojawią się, gdy projekt będzie publiczny.

## Zgłaszanie problemu
Strona ustawień Home Bridge → **Ustawienia** → zapisz **Diagnostyka do zgłoszenia błędu** (bez danych parowania, kodu, PIN-u, klucza i adresów IP), utwórz zgłoszenie (issue) na GitHubie i dołącz plik.
