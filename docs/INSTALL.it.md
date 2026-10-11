# Home Bridge for Remote 3 – Installazione

*Non ufficiale – non realizzata da Unfolded Circle, non certificata HomeKit. Stato: beta.*

Porta attività, macro e interruttori del telecomando in **Apple Casa** – controllabili con Siri, l'app Casa e automazioni, in entrambe le direzioni. Esempio: **pausa → luce accesa**, per andare in bagno con la luce.

## Requisiti
- Unfolded Circle Remote 3 (testato) o Remote Two (non ancora testato)
- iPhone con l'**app Casa**; per le automazioni un **hub domestico** (Apple TV o HomePod)
- Il **PIN del configuratore web** del telecomando

## Installazione
1. Scaricare `remote_home_bridge-v<versione>-aarch64.tar.gz` da **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configuratore web → **Integrazioni → + Aggiungi nuovo → Installa personalizzato** → scegliere il file.
3. Completare la configurazione con **Avanti** – mostra il codice di abbinamento e l'indirizzo della pagina impostazioni Home Bridge. Gli aggiornamenti arrivano automaticamente da GitHub (preimpostato).

## Abbinare ad Apple Casa (una volta)
1. iPhone: app Casa → **+ → Aggiungi accessorio** → scansionare il **codice QR**. Compare nella configurazione sul telecomando e nella **pagina impostazioni Home Bridge** (`http://<IP del telecomando>:9561` – lo stesso indirizzo del configuratore web del telecomando, con `:9561`), sezione **Abbinamento**.
2. «Accessorio non certificato» → **Aggiungi comunque** → scegliere una stanza → Fine.

## Scegliere le funzioni
Pagina impostazioni Home Bridge → **Impostazioni** → inserire il **PIN del configuratore web** (codice numerico, sul telecomando in Impostazioni → Configuratore web) → **Collega al telecomando** (una volta, il PIN non viene salvato). Poi spuntare attività, macro e interruttori in **Funzioni** → **Salva tutto**. I tuoi interruttori per i tasti si creano in **Interruttori**.

## Aggiornamenti
Pagina impostazioni Home Bridge → **Impostazioni** → **Installa aggiornamento** (oppure sul telecomando: integrazione → inizia la configurazione → spunta «Installa ora l'aggiornamento»). **Mai ricaricare il pacchetto** – altrimenti l'abbinamento con Apple Casa va perso.

## Segnalare un problema
Pagina impostazioni Home Bridge → **Impostazioni** → salvare **Diagnostica per segnalazione** (senza dati di abbinamento, codice, PIN, chiave o indirizzi IP), aprire una issue su GitHub e allegare il file.
