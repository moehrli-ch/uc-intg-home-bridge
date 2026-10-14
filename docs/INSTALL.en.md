# Home Bridge for Remote 3 – Installation

*Unofficial – not made by Unfolded Circle, not HomeKit certified. Status: beta.*

> ℹ️ **Depending on the firmware, menus and buttons may be named a bit differently or be missing.** Checked with firmware 2.8.4 and newer. Known: the "Update installed integration" tick only exists from 2.9.3; on narrow screens "+ Add new" is just "+". Can't find a name? Look up the firmware (web configurator → **Settings → General → Software update**) and mention it in the issue.

Brings activities, macros and switches of your remote into **Apple Home** – controllable with Siri, the Home app and automations, in both directions. Example: **pause pressed → lights on**, so the way to the loo is bright.

## Requirements
- Unfolded Circle Remote 3 (tested) or Remote Two (not tested yet)
- iPhone with the **Home app**; for automations a **home hub** (Apple TV or HomePod)
- The **web configurator PIN** of the remote

## Installation
1. Download `remote_home_bridge-v<version>-aarch64.tar.gz` from **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Web configurator of the remote → **Integrations → + Add new → Install custom** → choose the file.
3. Finish the setup with **Next** – it shows the pairing code and the address of the Home Bridge settings page.

## Pair with Apple Home (once)
1. iPhone: Home app → **+ → Add accessory** → scan the **QR code**. It is shown in the setup on the remote and on the **Home Bridge settings page** (`http://<IP of your remote>:9561` – the same address as the remote's web configurator, with `:9561`) under **Pairing**.
2. "Uncertified accessory" → **Add anyway** → choose a room → Done.

## Choose functions
Home Bridge settings page → **Settings** → enter the **Web configurator PIN** (number code, shown on the remote under Settings → Web configurator) → **Connect to the remote** (once, the PIN is not stored). Then tick activities, macros and switches under **Functions** → **Save all**. Create your own home switches for remote buttons under **Switches**.

## Updates
**Remote firmware 2.9.3 or newer** (currently beta firmware – web configurator → **Settings → General → Software update → Beta updates**): web configurator → **Integrations → + Add new → Install custom** → choose the new package → tick **"Update installed integration"**. Settings and pairing stay.

**Older firmware** (without this tick): either update the remote firmware first, **or** delete the integration and install it again. Then you have to set it up again: remove the bridge in the Home app (bridge → settings → Remove Bridge), pair again with the QR code, choose switches and functions again on the settings page and create the automations in the Home app again.

Automatic updates will come once the project is public.

## Reporting a problem
Home Bridge settings page → **Settings** → save **Diagnostics for bug report** (no pairing data, code, PIN, key or IP addresses), open an issue on GitHub and attach the file.
