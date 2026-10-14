# Home Bridge for Remote 3 – Instalación

*No oficial – no creada por Unfolded Circle, sin certificación HomeKit. Estado: beta.*

> ℹ️ **Según el firmware, los menús y botones pueden llamarse algo distinto o faltar.** Comprobado con firmware 2.8.4 y posteriores. Conocido: la marca "Update installed integration" solo existe desde 2.9.3; en pantallas estrechas "+ Add new" es solo "+". ¿No encuentras un nombre? Mira el firmware (configurador web → **Settings → General → Software update**) e indícalo en el issue.

Lleva actividades, macros e interruptores de tu mando a **Apple Casa** – controlables con Siri, la app Casa y automatizaciones, en ambos sentidos. Ejemplo: **pausa → luz encendida**, para ir al baño con luz.

## Requisitos
- Unfolded Circle Remote 3 (probado) o Remote Two (aún sin probar)
- iPhone con la **app Casa**; para automatizaciones un **hub** (Apple TV o HomePod)
- El **PIN del configurador web** del mando

## Instalación
1. Descargar `remote_home_bridge-v<versión>-aarch64.tar.gz` en **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configurador web (se muestra en inglés) → **Integrations → + Add new → Install custom** → elegir el archivo.
3. Terminar la configuración con **Siguiente** – muestra el código de emparejamiento y la dirección de la página de ajustes de Home Bridge.

## Vincular con Apple Casa (una vez)
1. iPhone: app Casa → **+ → Añadir accesorio** → escanear el **código QR**. Aparece en la configuración del mando y en la **página de ajustes de Home Bridge** (`http://<IP del mando>:9561` – la misma dirección que el configurador web del mando, con `:9561`), en **Emparejamiento**.
2. «Accesorio no certificado» → **Añadir de todos modos** → elegir una habitación → Listo.

## Elegir funciones
Página de ajustes de Home Bridge → **Ajustes** → introducir el **PIN del configurador web** (código numérico, en el mando en Ajustes → Configurador web) → **Conectar con el mando** (una vez, el PIN no se guarda). Después marcar actividades, macros e interruptores en **Funciones** → **Guardar todo**. Tus propios interruptores para las teclas se crean en **Interruptores**.

## Actualizaciones
**Firmware del mando 2.9.3 o más reciente** (por ahora firmware beta – configurador web, en inglés → **Settings → General → Software update → Beta updates**): configurador web (se muestra en inglés) → **Integrations → + Add new → Install custom** → elegir el paquete nuevo → marcar **"Update installed integration"**. Los ajustes y el emparejamiento se mantienen.

**Firmware más antiguo** (sin esta marca): o actualizas primero el firmware del mando, **o** borras la integración y la vuelves a instalar. Entonces hay que configurarlo todo de nuevo: eliminar el puente en la app Casa (puente → ajustes → Eliminar puente), emparejar de nuevo con el código QR, volver a elegir interruptores y funciones en la página de ajustes y crear de nuevo las automatizaciones en la app Casa.

Las actualizaciones automáticas llegarán cuando el proyecto sea público.

## Informar de un problema
Página de ajustes de Home Bridge → **Ajustes** → guardar **Diagnóstico para informe de error** (sin datos de emparejamiento, código, PIN, clave ni direcciones IP), abrir un issue en GitHub y adjuntar el archivo.
