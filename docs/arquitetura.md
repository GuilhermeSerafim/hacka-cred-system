# Arquitetura do aplicativo

Se amanhã mudar apenas a apresentação da fatura, o objetivo é publicar só o código de **Cartão**. A Credsystem relatou manter cerca de 100 apps de parceiros. Vincular toda mudança de tela a uma nova versão de cada app multiplica o trabalho de distribuição. Guilherme Serafim separou Conta e Cartão em dois domínios e deu a Cartão um caminho próprio de publicação. [Contexto da reunião](contexto-apresentacao.md) · [Decisão de arquitetura](adr/0001-publicar-cartao-independentemente-do-app.md)

O **monorepo com npm workspaces** permite desenvolver e testar Conta e Cartão em pacotes separados dentro do mesmo repositório. **Re.Pack** compila o código de Cartão para distribuição. **Module Federation** permite que o app Android instalado carregue uma versão compatível desse código durante o uso. O build principal é o **B**, que já inclui Cartão v1 para a primeira consulta. [Workspaces do projeto](../package.json) · [Configuração do app Android](../rspack.config.mjs)

## Quem cuida de quê

| Componente | Responsabilidade | Onde começar |
|---|---|---|
| App principal (*host*) | Controla login, sessão, tema e navegação com Expo Router. A Home consulta os produtos habilitados e monta seus resumos de saldo e fatura. | [Home](../app/home/index.tsx) · [Sessão](../contexts/AuthContext.tsx) |
| `@hacka-cred/conta` | Expõe `AccountScreen`. Consulta a conta, o saldo e as transações. Organiza os lançamentos e apresenta o extrato. | [Entrada pública](../packages/conta/index.ts) · [Consultas de Conta](../packages/conta/src/account.ts) |
| `@hacka-cred/cartao` | Expõe `CardScreen`. Apresenta limite, movimentações da fatura e histórico de faturas anteriores. | [Entrada pública](../packages/cartao/index.ts) · [Tela de Cartão](../packages/cartao/CardScreen.tsx) |
| Distribuição de Cartão | Empacota a versão remota, gera o manifesto e serve os arquivos. O carregador do app decide qual versão local abrir e quando buscar outra. | [Empacotamento remoto](../federation/rspack.remote.mjs) · [Carregador no app](../lib/federation/FederatedEntry.tsx) |

```mermaid
flowchart LR
    Host["App principal • sessão, Home e rotas"]
    Conta["Pacote Conta • AccountScreen"]
    Entrada["Entrada de Cartão no app • CardEntry"]
    Local["Cartão v1 incluído"]
    Remoto["Versão de Cartão baixada e validada"]
    API["API bancária • dados da conta e da fatura"]
    Host -->|Minha Conta| Conta
    Host -->|Meus Cartões| Entrada
    Entrada -->|Primeiro acesso no build B| Local
    Entrada -->|Reabertura com atualização pronta| Remoto
    Conta -->|Saldo e extrato| API
    Local -->|Fatura| API
    Remoto -->|Fatura| API
    Host -->|Resumos da Home| API
```

## O contrato entre o app e cada domínio

Ao abrir uma tela, a rota entrega três propriedades. **`request<T>(path)`** faz a consulta com a sessão ativa. **`onBack()`** devolve a pessoa à Home. **`mode`** informa o tema claro ou escuro. A rota de Conta monta `AccountScreen`. A rota de Cartão monta `CardEntry`, que seleciona a implementação de acordo com o build. A verificação de arquitetura bloqueia imports diretos entre os domínios. [Rota de Conta](../app/account/index.tsx) · [Rota de Cartão](../app/card/index.tsx) · [Verificação de dependências](../scripts/module-boundaries.cjs)

Por exemplo, quando a pessoa abre **Minha Conta**, a rota passa `request` para `AccountScreen`. O pacote consulta `/contas`, obtém o identificador e pede saldo e transações em paralelo. A função fornecida pelo app acrescenta o token a cada chamada. O token vem do login pela ponte do sandbox e fica no SecureStore. Se a API responder com HTTP 401, o app encerra a sessão. Assim, a regra de autenticação fica em um só lugar e os testes de Conta podem fornecer respostas conhecidas à mesma tela. [Ponte de login](../scripts/sandbox-login.cjs) · [Cliente autenticado](../lib/api/user/index.ts) · [Tratamento de sessão expirada](../lib/useBanking.ts)

## O caminho de uma mudança na fatura

O exemplo do hackathon acrescenta o título **“Resumo da fatura”**. É uma mudança no código da tela. O valor financeiro exibido continua vindo da API do sandbox. [Mudança de Cartão v2](../federation/remote-v2.tsx)

1. **Compilar e publicar.** Re.Pack gera o contêiner federado e o arquivo JavaScript da tela. O servidor da demonstração oferece os dois arquivos e o manifesto `release.json`, que descreve a versão, o contrato e os arquivos esperados. [Geração da versão](../scripts/card-release.cjs) · [Servidor de módulos](../scripts/card-serve.cjs)
2. **Abrir a fatura.** No build B, o app abre a versão local funcional. Como a v1 já vem instalada, o primeiro toque dispensa um download adicional de código. A consulta do valor atual usa a rede. Todos os clientes recebem a v1 na instalação, inclusive quem usa apenas Conta. [Decisão sobre o primeiro acesso](adr/0002-embutir-cartao-v1-no-app-principal.md)
3. **Decidir quando baixar.** Com uma versão local disponível, o app só procura a atualização opcional quando o Android indica que a conexão pode ser usada sem consumir a franquia. Se o custo da rede for desconhecido ou ela for tarifada, a pessoa segue usando a tela local. [Regra de rede](adr/0003-adiar-atualizacao-opcional-em-rede-tarifada.md) · [Política no código](../lib/federation/update-policy.cjs)
4. **Preparar e abrir a v2.** Para uma versão mais nova e compatível, o carregador verifica o espaço, grava em uma pasta temporária e confere tamanho e checksum de cada arquivo antes de mover a versão completa. Na próxima abertura de Cartão, o app importa a entrada federada. Uma interrupção ou falta de espaço descarta a tentativa parcial. Se a nova tela falhar ao carregar ou renderizar, o app recorre a uma versão funcional. [Armazenamento e importação](../lib/federation/storage.ts) · [Recuperação da tela](../lib/federation/FederatedEntry.tsx)

## Como executar e interpretar os testes

Na edição pública, o Android identifica o app pelo pacote `com.guilhermeserafim.hackacredsystem`. Os links do app usam o esquema `hackacredsystem`. Para limitar o build de release a uma arquitetura de CPU, defina `HACKA_CRED_ANDROID_ABI` antes de executar `npm run android:release`. [Configuração do app](../app.json) · [Build de release](../scripts/android-release.cjs)

| Ambiente | O que abre em Meus Cartões | Pergunta que responde |
|---|---|---|
| Expo Go com Metro | A tela de Cartão incluída no bundle de desenvolvimento | Com o mesmo login, a pessoa consegue consultar saldo, extrato e faturas no Android? |
| A · Tradicional | Cartão integrado na compilação do app | Quanto custa entregar Conta e Cartão juntos pela distribuição convencional? |
| **B · Principal** | Cartão v1 embutido, com carregador federado | Uma nova apresentação da fatura chega ao mesmo APK pela publicação de Cartão? |
| C · Sob demanda | Carregador federado que busca Cartão no primeiro uso | Quanto espaço se poupa na instalação e quanto se espera ao abrir Cartão pela primeira vez? |

**Para verificar as fronteiras**, execute `npm run architecture` na raiz. O grafo mostra três relações de código: app → Conta, app → Cartão e remoto → Cartão. Para exercitar o bloqueio de imports, execute `node --test scripts/tests/module-boundaries.check.cjs`. Para testar a política de atualização, use `npm run test:federation`. [Comandos de execução no Android](../README.md) · [Cenários de aceitação](especificacao-modularizacao.md)

**Evidência registrada em 05/12/2026.** No Android físico com Expo Go, as duas jornadas abriram com a mesma sessão. Saldo, limite e total de uma fatura anterior coincidiram com a API. O servidor local entregou Cartão v2 em dois arquivos que somaram **22.264 bytes de JavaScript**. A ativação de v2 no mesmo APK, o espaço instalado, o consumo de dados e a espera até o valor aparecer seguem pendentes de medição no aparelho. [Resultados e protocolo A/B/C](resultados-e-caso-teamworks.md)
