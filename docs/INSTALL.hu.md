# Home Bridge for Remote 3 – telepítés

*Nem hivatalos – nem az Unfolded Circle készítette, nincs HomeKit-tanúsítvány. Állapot: béta.*

> ℹ️ **A firmware-től függően a menük és gombok neve kicsit eltérhet, vagy hiányozhatnak.** 2.8.4-es és újabb firmware-rel ellenőrizve. Ismert: „A telepített integráció frissítése” jelölőnégyzet csak 2.9.3-tól létezik; keskeny képernyőn a „+ Új hozzáadása” csak „+”. Nem találsz egy nevet? Nézd meg a firmware-t (webes konfigurátor → **Beállítások → Általános → Szoftverfrissítés**) és add meg az issue-ban.

A távirányító tevékenységeit, makróit és kapcsolóit az **Apple Otthon** alkalmazásba hozza – vezérelhető Sirivel, az Otthon appal és automatizálásokkal, mindkét irányban. Példa: **szünet → felkapcsol a lámpa**, hogy a mosdóig vezető út világos legyen.

## Feltételek
- Unfolded Circle Remote 3 (tesztelve) vagy Remote Two (még nem tesztelt)
- iPhone az **Otthon** appal; automatizáláshoz **otthoni központ** (Apple TV vagy HomePod)
- A távirányító **webes konfigurátorának PIN-kódja**

## Telepítés
1. Töltsd le az `remote_home_bridge-v<verzió>-aarch64.tar.gz` fájlt a **Releases** oldalról: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Webes konfigurátor → **Integrációk → + Új hozzáadása → Egyedi telepítése** → válaszd ki a fájlt.
3. Fejezd be a beállítást a **Tovább** gombbal – megjeleníti a párosító kódot és a Home Bridge beállítási oldalának címét.

## Párosítás az Apple Otthonnal (egyszer)
1. iPhone: Otthon app → **+ → Kiegészítő hozzáadása** → olvasd be a **QR-kódot**. Megjelenik a távirányító beállításában és a **Home Bridge beállítási oldalán** (`http://<a távirányító IP-címe>:9561` – ugyanaz a cím, mint a távirányító webes konfigurátoráé, `:9561`-gyel) a **Párosítás** résznél.
2. „Nem tanúsított kiegészítő” → **Hozzáadás mindenképp** → válassz szobát → Kész.

## Funkciók kiválasztása
A Home Bridge beállítási oldala → **Beállítások** → add meg: **A webes konfigurátor PIN-kódja** (számkód, a távirányítón: Beállítások → Webes konfigurátor) → **Csatlakozás a távirányítóhoz** (egyszer, a PIN nem tárolódik). Ezután jelöld be a tevékenységeket, makrókat és kapcsolókat itt: **Funkciók** → **Összes mentése**. Saját kapcsolókat a gombokhoz itt hozhatsz létre: **Kapcsolók**.

## Frissítések
**A távirányító 2.9.3-as vagy újabb firmware-je** (jelenleg béta firmware – webes konfigurátor → **Beállítások → Általános → Szoftverfrissítés → Béta frissítések**): webes konfigurátor → **Integrációk → + Új hozzáadása → Egyedi telepítése** → válaszd ki az új csomagot → jelöld be: **„A telepített integráció frissítése”**. A beállítások és a párosítás megmaradnak.

**Régebbi firmware** (e jelölőnégyzet nélkül): vagy előbb frissítsd a távirányító firmware-jét, **vagy** töröld az integrációt és telepítsd újra. Ekkor mindent újra be kell állítani: távolítsd el a hidat az Otthon appban (híd → beállítások → Híd eltávolítása), párosítsd újra a QR-kóddal, a beállítási oldalon válaszd ki újra a kapcsolókat és funkciókat, és hozd létre újra az automatizálásokat az Otthon appban.

Az automatikus frissítések akkor jönnek, amikor a projekt nyilvános lesz.

## Hiba bejelentése
A Home Bridge beállítási oldala → **Beállítások** → mentsd: **Diagnosztika hibajelentéshez** (párosítási adatok, kód, PIN, kulcs és IP-címek nélkül), nyiss egy issue-t a GitHubon, és csatold a fájlt.
