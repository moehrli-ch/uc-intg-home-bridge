# Home Bridge for Remote 3 – Instalación

*No oficial – no creada por Unfolded Circle, sin certificación HomeKit. Estado: beta.*

Lleva actividades, macros e interruptores de tu mando a **Apple Casa** – controlables con Siri, la app Casa y automatizaciones, en ambos sentidos. Ejemplo: **pausa → luz encendida**, para ir al baño con luz.

## Requisitos
- Unfolded Circle Remote 3 (probado) o Remote Two (aún sin probar)
- iPhone con la **app Casa**; para automatizaciones un **hub** (Apple TV o HomePod)
- El **PIN del configurador web** del mando

## Instalación
1. Descargar `remote_home_bridge-v<versión>-aarch64.tar.gz` en **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configurador web → **Integraciones → Añadir → Instalar personalizada** → elegir el archivo.
3. Terminar la configuración con **Siguiente** – muestra el código de emparejamiento y la dirección del configurador. Las actualizaciones llegan automáticamente de GitHub (preajustado).

## Vincular con Apple Casa (una vez)
1. Abrir el **configurador**: `http://<IP de tu mando>:9561` (escribir `http://`).
2. iPhone: app Casa → **+ → Añadir accesorio** → escanear el **código QR** del configurador.
3. «Accesorio no certificado» → **Añadir de todos modos** → elegir habitación → Listo.

## Elegir funciones
Configurador → **Ajustes** → introducir el **PIN del configurador web** (código numérico, en el mando en Ajustes → Configurador web) → **Conectar con el mando** (una vez, el PIN no se guarda). Después marcar actividades, macros e interruptores en **Funciones** → **Guardar**. Tus propios interruptores para las teclas se crean en **Interruptores**.

## Actualizaciones
Configurador → **Ajustes** → **Instalar actualización** (o en el mando: integración → iniciar configuración → marcar «Instalar la actualización ahora»). **Nunca volver a subir el paquete** – se pierde el emparejamiento con Apple Casa.

## Informar de un problema
Configurador → **Ajustes** → guardar **Diagnóstico para informe de error** (sin datos de emparejamiento, código, PIN, clave ni direcciones IP), abrir un issue en GitHub y adjuntar el archivo.
