# Microfrontends no Android: o caso da fatura da Credsystem

**Se amanhã mudar só a tela da fatura, o que precisa ser publicado?** Na abertura do hackathon, a Credsystem relatou manter cerca de 100 aplicativos de parceiros. Uma alteração comum podia exigir uma nova submissão para cada app afetado. A Dupla 7 usou essa pergunta para desenhar um app bancário em React Native e escolher a fronteira de publicação de **Cartão**. [Contexto do desafio](docs/contexto-apresentacao.md)

**Resultado do experimento.** Compilamos a nova apresentação da fatura e servimos seus dois arquivos JavaScript, que somaram **22.264 bytes**. Em um Android físico, também validamos saldo, extrato e faturas na mesma sessão pelo Expo Go. São duas evidências distintas. A troca de v1 para v2 dentro do mesmo APK instalado continua pendente de validação. [Resultados e condições de medição](docs/resultados-e-caso-teamworks.md)

[Decisões de arquitetura](#decisões-de-arquitetura) · [Do código ao celular](#do-código-ao-celular) · [Experimento sem credenciais](#experimento-sem-credenciais) · [Executar no Android](#executar-no-android)

## Decisões de arquitetura

| Decisão | Como aplicamos | O que ganhamos e qual custo aceitamos |
|---|---|---|
| Modularizar por domínio | Conta cuida de saldo e extrato. Cartão cuida de limite, fatura e histórico. O app principal mantém a sessão, a Home e as rotas. | Cada tela pode ser testada com respostas conhecidas da API. O app e os módulos precisam preservar um contrato comum de consulta, navegação e tema. |
| Usar um monorepo com npm workspaces | Os pacotes `@dupla7/conta` e `@dupla7/cartao` vivem no mesmo repositório. A verificação de imports bloqueia dependências diretas nos dois sentidos. | Uma única revisão permite inspecionar os dois lados do contrato. Se os pacotes forem compilados juntos, a publicação da tela ainda acompanha a do app. |
| Aplicar o padrão de microfrontend mobile a Cartão | Re.Pack compila a tela de Cartão como artefato independente. Com Module Federation, o aplicativo instalado (*host*) pode carregar a entrada pública que esse artefato expõe. Conta continua embutida. | Uma mudança compatível na fatura ganha um caminho próprio de distribuição. A equipe passa a cuidar de compatibilidade, download, ativação e recuperação em caso de falha. |
| Incluir Cartão v1 na instalação | O build principal, **B**, abre uma versão local no primeiro toque. Se já houver Cartão funcional, o app adia uma atualização opcional quando a rede consome franquia ou o custo é desconhecido. | Quem vai conferir uma cobrança pode abrir a tela sem baixar seu código naquele momento. Quem usa apenas Conta também recebe os bytes de Cartão v1. A consulta do valor atualizado continua dependendo da API. |

A unidade de publicação pesou na escolha. **Pacotes locais** já permitiriam desenvolver e testar a fatura separadamente, com uma nova entrega do app para distribuí-la. **Uma atualização OTA do app** poderia entregar JavaScript compatível a aparelhos instalados, mantendo o app como unidade de atualização. **Uma tela dirigida pelo servidor** permitiria recombinar componentes que o cliente já conhece. Escolhemos a federação para experimentar uma mudança no próprio código de Cartão e observar até onde ela pode chegar sozinha. [ADR de publicação](docs/adr/0001-publicar-cartao-independentemente-do-app.md) · [ADR de primeiro acesso](docs/adr/0002-embutir-cartao-v1-no-app-principal.md) · [ADR de rede tarifada](docs/adr/0003-adiar-atualizacao-opcional-em-rede-tarifada.md)

## Do código ao celular

Na v2, a mudança é fácil de reconhecer: aparece o título **“Resumo da fatura”** acima da tela existente. A API continua fornecendo os valores financeiros. Assim, o experimento permite observar separadamente uma mudança de interface e uma consulta de dados. [Código da v2](federation/remote-v2.tsx)

```mermaid
flowchart LR
    Build["Re.Pack compila Cartão v2"] --> Server["Servidor de módulos: manifesto e JavaScript"]
    Host["App: sessão, Home e rotas"] --> Conta["Minha Conta · pacote local"]
    Host --> Entrada["Meus Cartões · CardEntry"]
    Entrada --> Local["Cartão v1 embutido"]
    Entrada -->|atualização permitida| Server
    Server -->|arquivos verificados| V2["Cartão v2 local para a próxima abertura"]
    Conta --> API["API do sandbox"]
    Local --> API
    V2 --> API
```

1. **A rota fornece o contrato.** Tanto Conta quanto Cartão recebem `request<T>(path)`, `onBack()` e `mode`. O módulo escolhe o que consultar. O host acrescenta o token à requisição, encerra a sessão em caso de HTTP 401 e implementa a volta à Home. A própria Home faz as consultas necessárias para seus resumos. [Rota de Conta](app/account/index.tsx) · [Rota de Cartão](app/card/index.tsx) · [Sessão nas consultas](lib/useBanking.ts) · [Home](app/home/index.tsx)
2. **A equipe publica Cartão.** O servidor local disponibiliza `release.json`, um contêiner e o arquivo de código da tela. O manifesto declara a versão, o contrato aceito e os tamanhos e checksums esperados. O remoto reutiliza React e React Native fornecidos pelo host. Uma mudança que exija uma nova capacidade nativa pode exigir outro APK. [Configuração do remoto](federation/rspack.remote.mjs) · [Geração do manifesto](scripts/card-release.cjs)
3. **O aparelho decide se pode usar a versão.** No build B, o carregador abre a versão local e procura uma atualização conforme a condição de rede. Ele verifica compatibilidade e espaço, baixa os arquivos em uma pasta temporária e confere tamanho e MD5. Na próxima abertura, importa `./CardScreen` e monta a exportação `CardEntry`. A política preserva uma versão funcional se a gravação ou a abertura falhar. [Carregador](lib/federation/FederatedEntry.tsx) · [Armazenamento e importação](lib/federation/storage.ts)

## O que os testes demonstram

| Pergunta | Evidência da dupla |
|---|---|
| O cliente consegue consultar os dois produtos? | No Expo Go 58.0.5, em Android físico, um único login abriu Conta, Cartão e faturas anteriores. Saldo, limite e total de uma fatura conferida coincidiram com o sandbox. |
| Os domínios dependem um do outro? | Os testes exercitaram as telas isoladamente. O grafo de imports mostrou app → Conta, app → Cartão e remoto → Cartão. A regra rejeitou tentativas de importar um domínio dentro do outro. |
| Quanto custou embutir a primeira tela? | O JavaScript descomprimido do host B ficou **10.422 bytes** maior que o de C, que baixa Cartão sob demanda. O protocolo prevê medir separadamente download, espaço instalado, tráfego e tempo até a fatura aparecer. |
| O cliente já recebeu v2 pelo APK? | A dupla verificou os arquivos servidos e testou a política de atualização. A prova no aparelho ainda exige instalar B uma vez, publicar somente Cartão v2, reabrir a fatura e registrar o novo título com as mesmas versões de app e Conta. |

As medidas acima pertencem à execução do hackathon em 05/12/2026. O protocolo compara três variantes: **A** entrega ambos os domínios no app, **B** acrescenta federação com Cartão v1 embutido e **C** usa federação com Cartão sob demanda. **B − A** investiga o custo da federação com os mesmos recursos iniciais. **B − C** investiga o custo de garantir a primeira tela local. A comparação física exige a mesma revisão, aparelho e rede. [Cenários de aceitação](docs/especificacao-modularizacao.md) · [Artefatos medidos e resultados pendentes](docs/resultados-e-caso-teamworks.md)

Esta edição pública parte da revisão `5bd6473` do trabalho da Dupla 7 e já inclui a correção dos ícones de Minha Conta. Os identificadores das medições nos documentos correspondem às revisões históricas do projeto do hackathon. O acesso ao sandbox para repetir a jornada financeira depende das credenciais fornecidas pela organização.

## Experimento sem credenciais

Com Node.js 22.18 ou compatível e npm 10, execute na raiz do repositório:

```sh
npm ci
npm run architecture
node --test scripts/tests/module-boundaries.check.cjs
npm run test:federation
npm test -- --runInBand
```

Para acompanhar uma publicação, compile e sirva **apenas Cartão**:

```sh
npm run card:bundle -- 2
npm run card:serve -- 2
```

Com o servidor em execução, abra `http://127.0.0.1:4318/release.json`. Confira `version`, `contract` e os arquivos listados. O manifesto em disco fica em `dist/card/v2/release.json`. Essa etapa reproduz a distribuição local do código sem precisar do sandbox bancário. [Servidor do módulo](scripts/card-serve.cjs)

Na reprodução de **07/12/2026** neste repositório público, o servidor entregou `Cartao.container.js.bundle` (11.152 bytes) e `federation_remote-v2_tsx.chunk.bundle` (11.112 bytes). Conferimos o tamanho e o MD5 de cada resposta contra o manifesto. A soma reproduziu os **22.264 bytes** do hackathon.

## Executar no Android

**Ambiente.** O app usa React Native 0.88.1, Expo SDK 58 e Re.Pack 5.5.0. Para os fluxos com dados financeiros, configure localmente a coleção fornecida a quem tem acesso ao sandbox. A ponte usa seus parâmetros privados no computador. O celular recebe o token e o guarda no SecureStore. Os dados de teste correspondem a `username` e `password` da coleção autorizada. [Configuração da coleção](materiais/README.md)

### Jornada funcional pelo Expo Go

Com as dependências instaladas, abra o Expo Go compatível com o SDK 58 e conecte um Android autorizado ao ADB. Se `adb devices` mostrar mais de um transporte, defina `ANDROID_SERIAL` para o aparelho escolhido. No computador, execute:

```sh
adb reverse tcp:4317 tcp:4317
npm run sandbox -- --expo
```

Em outro terminal, encaminhe a porta informada pelo Metro. Por exemplo, para 8081, execute `adb reverse tcp:8081 tcp:8081` e abra `exp://127.0.0.1:8081` no Expo Go. A ponte configura os endereços da API e do login para essa instância do Metro. Para usar a mesma rede Wi-Fi sem ADB, execute `npm run sandbox -- --expo --lan` e leia o QR code. Nesse modo o login passa por HTTP local na rede de desenvolvimento. Se o computador tiver várias interfaces, `SANDBOX_LAN_IP` seleciona o IPv4 do Wi-Fi.

Entre com o usuário de teste, abra **Minha Conta**, confira o saldo e um lançamento. Volte à Home, abra **Meus Cartões** e consulte **Faturas anteriores**. O Expo Go carrega a versão de Cartão incluída pelo Metro. [Telas e estados esperados](DESAFIO.md)

### Publicação independente no APK B

Para compilar o APK, o ambiente da dupla usou JDK 21, Gradle Wrapper, Android SDK 37, Build Tools 37.0.0, NDK 27.1.12297006, CMake 3.22.1 e ADB. Configure `ANDROID_HOME` e inclua `platform-tools` no `PATH`. Com a API acessível e o servidor de módulos desligado, prepare o aparelho:

```sh
npm run android:release -- B
adb install -r dist/apk/credsystem-B.apk
adb reverse tcp:4317 tcp:4317
adb reverse tcp:4318 tcp:4318
npm run sandbox
```

Faça a primeira execução em uma instalação limpa. Abra **Meus Cartões** e observe a v1. Volte à Home. Em outro terminal, compile e sirva a v2 com os dois comandos da seção anterior. Em uma rede que o Android classifique como não tarifada, abra **Meus Cartões**, aguarde o download e reabra a tela. O critério de sucesso é ver **“Resumo da fatura”** nesse mesmo APK. Para reproduzir o comparativo, o script de release também aceita `A` e `C`. [Configuração dos builds](rspack.config.mjs) · [Roteiro de verificação](docs/especificacao-modularizacao.md)

## Onde continuar o estudo

- **No código da dupla:** comece pela rota, passe pelo contrato público do pacote e acompanhe a consulta ou o carregamento. [Guia da arquitetura](docs/arquitetura.md) · [Pacote Conta](packages/conta/index.ts) · [Pacote Cartão](packages/cartao/index.ts) · [Guia de engenharia](docs/README.md)
- **No conceito:** Cam Jackson descreve a divisão do frontend por capacidades de negócio e a integração em um produto único. Aqui, a capacidade escolhida foi a consulta de cartão e a fronteira testada foi a publicação da tela da fatura. [Micro Frontends, de Cam Jackson](https://martinfowler.com/articles/micro-frontends.html)
- **Em outro produto:** a Teamworks já mantinha sete miniapps em pacotes npm e ainda dependia do ciclo de publicação do host. Segundo a Callstack, após separar os processos de entrega, uma mudança de miniapp passou de um a dois dias para cerca de dez minutos. Essa medida é da Teamworks. [Estudo de caso da Callstack](https://www.callstack.com/case-studies/accelerating-teamworks-mobile-delivery-with-re-pack-and-module-federation)
