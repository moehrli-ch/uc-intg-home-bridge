# Home Bridge for Remote 3 – Installazione

*Non ufficiale – non realizzata da Unfolded Circle, non certificata HomeKit. Stato: beta.*

> ℹ️ **A seconda del firmware, menu e pulsanti possono chiamarsi in modo un po' diverso o mancare.** Verificato con firmware 2.8.4 e più recenti. Noto: la spunta «Aggiorna l'integrazione installata» esiste solo dalla 2.9.3; su schermi stretti «+ Aggiungi nuovo» è solo «+». Non trovi un nome? Controlla il firmware (configuratore web → **Impostazioni → Generale → Aggiornamento software**) e indicalo nell'issue.

Porta attività, macro e interruttori del telecomando in **Apple Casa** – controllabili con Siri, l'app Casa e automazioni, in entrambe le direzioni. Esempio: **pausa → luce accesa**, per andare in bagno con la luce.

## Requisiti
- Unfolded Circle Remote 3 (testato) o Remote Two (non ancora testato)
- iPhone con l'**app Casa**; per le automazioni un **hub domestico** (Apple TV o HomePod)
- Il **PIN del configuratore web** del telecomando

## Installazione
1. Scaricare `remote_home_bridge-v<versione>-aarch64.tar.gz` da **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configuratore web → **Integrazioni → + Aggiungi nuovo → Installa personalizzato** → scegliere il file.
3. Completare la configurazione con **Avanti** – mostra il codice di abbinamento e l'indirizzo della pagina impostazioni Home Bridge.

## Abbinare ad Apple Casa (una volta)
1. iPhone: app Casa → **+ → Aggiungi accessorio** → scansionare il **codice QR**. Compare nella configurazione sul telecomando e nella **pagina impostazioni Home Bridge** (`http://<IP del telecomando>:9561` – lo stesso indirizzo del configuratore web del telecomando, con `:9561`), sezione **Abbinamento**.
2. «Accessorio non certificato» → **Aggiungi comunque** → scegliere una stanza → Fine.

## Scegliere le funzioni
Pagina impostazioni Home Bridge → **Impostazioni** → inserire il **PIN del configuratore web** (codice numerico, sul telecomando in Impostazioni → Configuratore web) → **Collega al telecomando** (una volta, il PIN non viene salvato). Poi spuntare attività, macro e interruttori in **Funzioni** → **Salva tutto**. I tuoi interruttori per i tasti si creano in **Interruttori**.

## Aggiornamenti
**Firmware del telecomando 2.9.3 o più recente** (attualmente firmware beta – configuratore web → **Impostazioni → Generale → Aggiornamento software → Aggiornamenti beta**): configuratore web → **Integrazioni → + Aggiungi nuovo → Installa personalizzato** → scegliere il nuovo pacchetto → spuntare **«Aggiorna l'integrazione installata»**. Impostazioni e abbinamento restano.

**Firmware più vecchio** (senza questa spunta): aggiornare prima il firmware del telecomando, **oppure** eliminare l'integrazione e reinstallarla. Poi va tutto rifatto: rimuovere il bridge nell'app Casa (bridge → impostazioni → Rimuovi bridge), abbinare di nuovo con il codice QR, scegliere di nuovo interruttori e funzioni nella pagina impostazioni e ricreare le automazioni nell'app Casa.

Gli aggiornamenti automatici arriveranno quando il progetto sarà pubblico.

## Segnalare un problema
Pagina impostazioni Home Bridge → **Impostazioni** → salvare **Diagnostica per segnalazione** (senza dati di abbinamento, codice, PIN, chiave o indirizzi IP), aprire una issue su GitHub e allegare il file.
