# Home Bridge for Remote 3 – Instalação

*Não oficial – não feita pela Unfolded Circle, não certificada HomeKit. Estado: beta.*

Leva atividades, macros e interruptores do comando para a **Apple Casa** – controláveis com Siri, a app Casa e automatizações, nos dois sentidos. Exemplo: **pausa → luz acesa**, para ir à casa de banho com luz.

## Requisitos
- Unfolded Circle Remote 3 (testado) ou Remote Two (ainda não testado)
- iPhone com a **app Casa**; para automatizações um **hub** (Apple TV ou HomePod)
- O **PIN do configurador web** do comando

## Instalação
1. Transferir `remote_home_bridge-v<versão>-aarch64.tar.gz` em **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configurador web → **Integrações → Adicionar → Instalar personalizada** → escolher o ficheiro.
3. Concluir a configuração com **Seguinte** – mostra o código de emparelhamento e o endereço do configurador. As atualizações chegam automaticamente do GitHub (predefinido).

## Emparelhar com a Apple Casa (uma vez)
1. Abrir o **configurador**: `http://<IP do comando>:9561` (escrever `http://`).
2. iPhone: app Casa → **+ → Adicionar acessório** → ler o **código QR** do configurador.
3. «Acessório não certificado» → **Adicionar mesmo assim** → escolher divisão → Concluído.

## Escolher funções
Configurador → **Definições** → introduzir o **PIN do configurador web** (código numérico, no comando em Definições → Configurador web) → **Ligar ao comando** (uma vez, o PIN não é guardado). Depois marcar atividades, macros e interruptores em **Funções** → **Guardar**. Os teus interruptores para as teclas criam-se em **Interruptores**.

## Atualizações
Configurador → **Definições** → **Instalar atualização** (ou no comando: integração → iniciar configuração → marcar «Instalar atualização agora»). **Nunca voltar a carregar o pacote** – perde-se o emparelhamento com a Apple Casa.

## Comunicar um problema
Configurador → **Definições** → guardar **Diagnóstico para relatório de erro** (sem dados de emparelhamento, código, PIN, chave ou endereços IP), abrir um issue no GitHub e anexar o ficheiro.
