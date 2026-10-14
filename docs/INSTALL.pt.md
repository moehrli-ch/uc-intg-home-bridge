# Home Bridge for Remote 3 – Instalação

*Não oficial – não feita pela Unfolded Circle, não certificada HomeKit. Estado: beta.*

> ℹ️ **Conforme o firmware, os menus e botões podem ter nomes um pouco diferentes ou faltar.** Verificado com firmware 2.8.4 e mais recente. Conhecido: a marca "Update installed integration" só existe a partir da 2.9.3; em ecrãs estreitos "+ Add new" é só "+". Não encontras um nome? Vê o firmware (configurador web → **Settings → General → Software update**) e indica-o no issue.

Leva atividades, macros e interruptores do comando para a **Apple Casa** – controláveis com Siri, a app Casa e automatizações, nos dois sentidos. Exemplo: **pausa → luz acesa**, para ir à casa de banho com luz.

## Requisitos
- Unfolded Circle Remote 3 (testado) ou Remote Two (ainda não testado)
- iPhone com a **app Casa**; para automatizações um **hub** (Apple TV ou HomePod)
- O **PIN do configurador web** do comando

## Instalação
1. Transferir `remote_home_bridge-v<versão>-aarch64.tar.gz` em **Releases**: https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configurador web (aparece em inglês) → **Integrations → + Add new → Install custom** → escolher o ficheiro.
3. Concluir a configuração com **Seguinte** – mostra o código de emparelhamento e o endereço da página de definições da Home Bridge.

## Emparelhar com a Apple Casa (uma vez)
1. iPhone: app Casa → **+ → Adicionar acessório** → ler o **código QR**. Aparece na configuração do comando e na **página de definições da Home Bridge** (`http://<IP do comando>:9561` – o mesmo endereço do configurador web do comando, com `:9561`), em **Emparelhamento**.
2. «Acessório não certificado» → **Adicionar mesmo assim** → escolher uma divisão → Concluído.

## Escolher funções
Página de definições da Home Bridge → **Definições** → introduzir o **PIN do configurador web** (código numérico, no comando em Definições → Configurador web) → **Ligar ao comando** (uma vez, o PIN não é guardado). Depois marcar atividades, macros e interruptores em **Funções** → **Guardar tudo**. Os teus interruptores para as teclas criam-se em **Interruptores**.

## Atualizações
**Firmware do comando 2.9.3 ou mais recente** (por agora firmware beta – configurador web, em inglês → **Settings → General → Software update → Beta updates**): configurador web (aparece em inglês) → **Integrations → + Add new → Install custom** → escolher o pacote novo → marcar **"Update installed integration"**. As definições e o emparelhamento mantêm-se.

**Firmware mais antigo** (sem esta marca): ou atualizas primeiro o firmware do comando, **ou** apagas a integração e voltas a instalá-la. Depois tens de configurar tudo de novo: remover a ponte na app Casa (ponte → definições → Remover ponte), emparelhar de novo com o código QR, voltar a escolher interruptores e funções na página de definições e criar de novo as automatizações na app Casa.

As atualizações automáticas chegam quando o projeto for público.

## Comunicar um problema
Página de definições da Home Bridge → **Definições** → guardar **Diagnóstico para relatório de erro** (sem dados de emparelhamento, código, PIN, chave ou endereços IP), abrir um issue no GitHub e anexar o ficheiro.
