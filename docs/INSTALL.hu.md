# Home Bridge for Remote 3 – telepítés

*Nem hivatalos – nem az Unfolded Circle készítette, nincs HomeKit-tanúsítvány. Állapot: béta.*

A távirányító tevékenységeit, makróit és kapcsolóit az **Apple Otthon** alkalmazásba hozza – vezérelhető Sirivel, az Otthon appal és automatizálásokkal, mindkét irányban. Példa: **szünet → felkapcsol a lámpa**, hogy a mosdóig vezető út világos legyen.

## Feltételek
- Unfolded Circle Remote 3 (tesztelve) vagy Remote Two (még nem tesztelt)
- iPhone az **Otthon** appal; automatizáláshoz **otthoni központ** (Apple TV vagy HomePod)
- A távirányító **webes konfigurátorának PIN-kódja**

## Telepítés
1. Töltsd le az `remote_home_bridge-v<verzió>-aarch64.tar.gz` fájlt a **Releases** oldalról: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webes konfigurátor → **Integrációk → + Új hozzáadása → Egyedi telepítése** → válaszd ki a fájlt.
3. Fejezd be a beállítást a **Tovább** gombbal – megjeleníti a párosító kódot és a Home Bridge beállítási oldalának címét. A frissítések automatikusan érkeznek a GitHubról (alapbeállítás).

## Párosítás az Apple Otthonnal (egyszer)
1. iPhone: Otthon app → **+ → Kiegészítő hozzáadása** → olvasd be a **QR-kódot**. Megjelenik a távirányító beállításában és a **Home Bridge beállítási oldalán** (`http://<a távirányító IP-címe>:9561` – ugyanaz a cím, mint a távirányító webes konfigurátoráé, `:9561`-gyel) a **Párosítás** résznél.
2. „Nem tanúsított kiegészítő” → **Hozzáadás mindenképp** → válassz szobát → Kész.

## Funkciók kiválasztása
A Home Bridge beállítási oldala → **Beállítások** → add meg: **A webes konfigurátor PIN-kódja** (számkód, a távirányítón: Beállítások → Webes konfigurátor) → **Csatlakozás a távirányítóhoz** (egyszer, a PIN nem tárolódik). Ezután jelöld be a tevékenységeket, makrókat és kapcsolókat itt: **Funkciók** → **Összes mentése**. Saját kapcsolókat a gombokhoz itt hozhatsz létre: **Kapcsolók**.

## Frissítések
A Home Bridge beállítási oldala → **Beállítások** → **Frissítés telepítése** (vagy a távirányítón: integráció → beállítás indítása → „Frissítés telepítése most”). **Soha ne töltsd fel újra** – különben megszűnik a párosítás az Apple Otthonnal.

## Hiba bejelentése
A Home Bridge beállítási oldala → **Beállítások** → mentsd: **Diagnosztika hibajelentéshez** (párosítási adatok, kód, PIN, kulcs és IP-címek nélkül), nyiss egy issue-t a GitHubon, és csatold a fájlt.
