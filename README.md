# Como mudar a tela da fatura em um app Android já instalado?

Sou Guilherme Serafim e desenvolvi este aplicativo individualmente para o hackathon da Credsystem. O app usa React Native e oferece duas jornadas depois do login. Em **Minha Conta**, a pessoa consulta saldo e extrato. Em **Meus Cartões**, vê limite, fatura e histórico. Na abertura do evento, a Credsystem contou que mantinha cerca de 100 apps de parceiros. Se vários parceiros usam a mesma tela de fatura, uma pequena mudança nessa tela pode exigir uma nova publicação de cada app na loja. [Contexto do evento](docs/contexto-apresentacao.md) · [Desafio proposto](DESAFIO.md)

Para estudar esse problema, fiz uma mudança visível no celular.

| Ao abrir Meus Cartões | O que aparece |
|---|---|
| **Cartão v1** — primeira versão do código da tela | A tela de Cartão com limite, movimentações e faturas anteriores. |
| **Cartão v2** — segunda versão do mesmo código | A mesma tela, agora com o título **“Resumo da fatura”** logo acima. |

Os valores continuam vindo da **API**, o serviço que o app consulta para obter os dados financeiros. Uma compra nova pode mudar o total mesmo com a tela v1. Acrescentar o título muda o código que desenha a tela. A pergunta do experimento é se o app consegue receber **esse código** depois da instalação, mantendo a mesma versão de Conta. [Ver a v1](federation/remote-v1.tsx) · [Ver o que a v2 acrescenta](federation/remote-v2.tsx)

**O que já foi verificado.** No Android físico, percorri Conta e Cartão com um único login. No computador, publiquei Cartão v2 em um servidor local e baixei os dois arquivos de código. Falta a prova que liga as duas pontas. O teste exige reabrir **Meus Cartões** no mesmo app Android instalado e ver o novo título aparecer. [Evidências e medições](docs/resultados-e-caso-teamworks.md)

[Comparar as arquiteturas](#quais-arquiteturas-poderiam-entregar-essa-mudança) · [Entender as decisões](#por-que-escolhi-essa-arquitetura) · [Ler o comparativo A/B/C](#o-que-são-os-testes-a-b-e-c) · [Reproduzir o experimento](#como-reproduzir)

## Quais arquiteturas poderiam entregar essa mudança?

Dividi o produto por **domínio**, uma responsabilidade que faz sentido para o cliente. Conta conhece saldo e extrato. Cartão conhece limite e fatura. O app principal cuida do login, da tela inicial e da navegação. Organizei os dois domínios em pacotes no mesmo repositório, um **monorepo**. O recurso *workspaces* do npm conecta esses pacotes ao app. Com isso, posso alterar a fatura e testar Cartão isoladamente. Resta decidir **o que precisa ser publicado** para o cliente ver a mudança.

| Caminho considerado | Como o título chegaria ao celular | Quando esse caminho faz sentido |
|---|---|---|
| **App modular com pacotes locais** | A mudança em Cartão entra em uma nova versão do app, distribuída pela loja. | Quando basta desenvolver os domínios em separado e há um ciclo comum de publicação. É a opção com menos componentes para operar. |
| **Atualização do app pela rede (OTA, *over the air*)** | As instalações compatíveis recebem uma atualização de JavaScript e imagens. Na opção estudada, a unidade publicada ainda é o app. | Quando o objetivo é entregar mudanças compatíveis entre lançamentos da loja e os domínios podem ser publicados juntos. |
| **Interface dirigida pelo servidor (SDUI, *server-driven UI*)** | O servidor envia uma descrição da tela, por exemplo, “exiba este título antes da lista”. O app precisa já saber desenhar e posicionar esses elementos. | Quando os parceiros precisam de composições diferentes usando um repertório conhecido. Um componente ou comportamento novo pode exigir código no cliente. |
| **Microfrontend mobile com Module Federation** | O código de Cartão tem publicação própria. O app compatível consegue carregá-lo quando a pessoa usa essa parte do produto. | Quando a experiência de um domínio precisa evoluir em um ciclo próprio. Isso exige cuidar do download, da compatibilidade e da recuperação. Foi o caminho escolhido para Cartão. |

Um **microfrontend**, neste projeto, é uma parte da interface que tem uma responsabilidade de negócio, uma entrada conhecida pelo app e um caminho próprio de entrega. Só Cartão recebeu esse mecanismo. Conta ficou integrada ao app e serviu de referência. Se apenas a fatura mudar, o extrato deve continuar funcionando na mesma instalação. [Arquitetura implementada](docs/arquitetura.md) · [O conceito de microfrontends, por Cam Jackson](https://martinfowler.com/articles/micro-frontends.html)

## Por que escolhi essa arquitetura?

Um **ADR** (*Architecture Decision Record*, ou registro de decisão arquitetural) registra o problema, as alternativas consideradas e as consequências da escolha. As três decisões do projeto respondem a momentos diferentes da mesma jornada.

1. **Quando mudo a tela da fatura, o que preciso publicar?** Escolhi publicar **Cartão**. O Re.Pack gera os arquivos de JavaScript da tela. O Module Federation permite que o app principal, chamado de *host*, abra a tela exposta por esses arquivos durante o uso. Integrei esse mecanismo na rota real **Meus Cartões** para que a prova pudesse acontecer dentro do mesmo app que fez o login. A contrapartida é manter um contrato compatível entre versões. Se a tela precisar de uma biblioteca nativa que o aplicativo instalado ainda não contém, pode ser necessário distribuir um novo app. [ADR 0001 · Publicar Cartão separadamente](docs/adr/0001-publicar-cartao-independentemente-do-app.md)
2. **Ao abrir a fatura pela primeira vez, o cliente deveria esperar pelo download da tela?** Escolhi incluir **Cartão v1** na instalação. Consultar a fatura é uma das duas jornadas centrais, inclusive para quem tem internet limitada. Com a tela já presente, basta consultar a API para buscar os dados atuais. O custo aparece na instalação de todos, inclusive de quem usa apenas Conta. [ADR 0002 · Incluir a primeira tela na instalação](docs/adr/0002-embutir-cartao-v1-no-app-principal.md)
3. **Se a v1 funciona e o cliente está usando a franquia de dados, vale baixar a v2 agora?** Escolhi adiar a atualização. A pessoa pode conferir a fatura atual usando a apresentação anterior. A atualização visual opcional fica para uma próxima verificação em que o Android indique que a conexão não é tarifada. Se faltar espaço ou o download for interrompido, o carregador descarta os arquivos parciais e conserva a versão funcional. [ADR 0003 · Adiar o download opcional](docs/adr/0003-adiar-atualizacao-opcional-em-rede-tarifada.md) · [Política de recuperação](docs/especificacao-modularizacao.md)

## Por onde a mudança passa no código?

Na rota de Cartão, o host fornece uma função para consultar a API usando a sessão ativa (`request`), uma ação para voltar à Home (`onBack`) e o tema claro ou escuro (`mode`). Esse acordo é o **contrato** da tela. Assim, Cartão consegue buscar a fatura sem importar código de Conta nem implementar um segundo login. Conta recebe o mesmo tipo de ajuda para abrir o extrato. O token de login fica sob responsabilidade do app principal. [Rota de Cartão](app/card/index.tsx) · [Rota de Conta](app/account/index.tsx) · [Consultas autenticadas](lib/useBanking.ts)

O desenho acompanha o app que já inclui Cartão v1, chamado de **build B** no experimento. Quando a pessoa abre a fatura, a API bancária fornece os **valores**. Quando publico uma nova tela, o servidor de módulos fornece o **código**.

```mermaid
flowchart LR
    Cartao["Mudança no título da fatura em Cartão"] -->|Re.Pack compila| Modulos["Servidor de módulos"]
    Modulos -->|Cartão v2 compatível| App["App instalado com Cartão v1"]
    App -->|Consulta com a sessão ativa| API["API bancária"]
    API -->|Limite e movimentações| App
```

No servidor de módulos, `release.json` é o **manifesto**, uma lista da versão disponível, do contrato que ela exige e dos arquivos para baixar. Quando a rede permite, o host lê essa lista, verifica compatibilidade e espaço livre e baixa os arquivos para uma pasta temporária. Antes de ativá-los, o host compara o tamanho e a soma de verificação (MD5) de cada arquivo com o manifesto. Se tudo estiver em ordem, a próxima abertura de **Meus Cartões** tenta usar a nova tela. Se ela falhar ao abrir, o build B pode voltar à v1 que já vem instalada. [Empacotamento do remoto](federation/rspack.remote.mjs) · [Armazenamento e verificação](lib/federation/storage.ts) · [Seleção da tela](lib/federation/FederatedEntry.tsx)

## O que são os testes A, B e C?

**A, B e C são três maneiras de montar o mesmo aplicativo** para um experimento de engenharia. Cada montagem é um *build*. Quando o resultado é um arquivo instalável no Android, esse arquivo é o **APK**. As letras identificam como o app recebe Cartão. Os números **v1** e **v2** identificam qual edição da tela da fatura ele mostra. Por exemplo, uma pessoa pode instalar **o build B uma vez** e, em tese, passar de **Cartão v1** para **Cartão v2** nesse mesmo app.

| Build | O que vem instalado | O que acontece se a pessoa abrir Cartão pela primeira vez? | Como recebe uma mudança compatível na fatura? |
|---|---|---|---|
| **A · Tradicional** | Conta e Cartão v1, juntos. | A tela local abre e consulta a API. | A mudança chega em outra versão do app. |
| **B · Federado com Cartão incluído** | Conta, Cartão v1 e o carregador de módulos. | A tela local abre e consulta a API, inclusive se o servidor de módulos estiver indisponível. | O carregador pode obter Cartão v2 separadamente. **Esta é a arquitetura escolhida.** |
| **C · Federado sob demanda** | Conta e o carregador. | O app precisa obter o código de Cartão antes de mostrar a primeira fatura. Se a rede consumir franquia ou o custo for desconhecido, o cliente vê o tamanho estimado e decide se baixa. Se o primeiro download falhar, pode tentar de novo ou voltar à Home. | Depois de obter a primeira versão, o carregador também pode buscar Cartão v2 separadamente. |

**Por que três builds?** De A para C, duas coisas mudam ao mesmo tempo. O app ganha um carregador, e a tela deixa de vir instalada. B permite fazer duas comparações em que só uma escolha muda. [Configuração que gera as três variantes](rspack.config.mjs)

| Comparação | O que permanece igual | Pergunta que ela responde |
|---|---|---|
| **B menos A** | Ambos começam com Conta e Cartão disponíveis localmente. | Quanto custa acrescentar a capacidade de atualizar Cartão separadamente? |
| **B menos C** | Ambos têm o mesmo mecanismo de atualização. | Quanto custa entregar Cartão já instalado? Em troca, quanta espera ele evita no primeiro toque? |

**O que medi no computador.** Recompilei as três variantes a partir da mesma revisão (`d89eb26`), com Node.js 22.18.0 e a mesma URL de exemplo. Medi o JavaScript de produção em disco, minificado e sem compressão. O arquivo principal se chama `index.bundle`. A última coluna soma a ele os arquivos auxiliares de JavaScript do app. [Código usado nas três compilações](https://github.com/GuilhermeSerafim/hacka-cred-system/commit/d89eb26cadd03cc28cacd933c6544eae7a593859)

| Variante | Só o arquivo principal | Principal + JavaScript auxiliar |
|---|---:|---:|
| A · Tradicional | 1.430.008 bytes | 1.437.676 bytes |
| B · Federado com Cartão incluído | 1.469.430 bytes | 1.470.750 bytes |
| C · Federado sob demanda | 1.459.008 bytes | 1.460.328 bytes |

- **Acrescentar a federação (B menos A)** aumentou o arquivo principal em **39.422 bytes**. Contando também os auxiliares, o aumento foi de **33.074 bytes**.
- **Incluir Cartão na instalação (B menos C)** acrescentou **10.422 bytes** de JavaScript nas duas formas de contar. No build B, esse código local permite abrir a tela mesmo com o servidor de módulos fora do ar.
- **Publicar Cartão v2** gerou **22.264 bytes** em dois arquivos servidos pelo servidor de módulos. Essa medição trata de uma atualização posterior e exclui o manifesto e as consultas à API. [Histórico das medições](docs/resultados-e-caso-teamworks.md)

Para saber o custo **para o cliente**, falta instalar cada variante do zero **no mesmo Android**, com o mesmo tipo de rede e a mesma API. O roteiro mede MB baixados e ocupados, KB de código e de dados financeiros separadamente, e segundos do toque até **a tela aparecer** e até **o valor aparecer**. Uma interface local pode abrir imediatamente e ainda precisar esperar pela resposta da API. [Protocolo no aparelho](docs/resultados-e-caso-teamworks.md#espaço-no-android-e-primeiro-acesso-à-fatura)

## O que já foi demonstrado?

| Onde | Como verifiquei | Resultado |
|---|---|---|
| Android físico com **Expo Go**, o app de desenvolvimento do Expo | Fiz login, abri Conta, voltei à Home e abri Cartão e o histórico. | Saldo, limite disponível e o total de uma fatura anterior coincidiram com o sandbox, o ambiente de testes da organização. O Expo Go usou a tela local. |
| Testes automatizados | Testei as telas com respostas de exemplo e tentei criar uma dependência direta entre os pacotes nos dois sentidos. Simulei também incompatibilidade, falta de espaço e rede tarifada. | A regra de arquitetura bloqueou as duas dependências. Os testes verificam quando adiar o download e como preservar a versão funcional. |
| Servidor local, usando o repositório público | Compilei Cartão v2, baixei os dois arquivos e conferi seus tamanhos e checksums com o manifesto. | O arquivo que expõe o módulo teve **11.152 bytes** e o arquivo com o código da tela teve **11.112 bytes** na reprodução de 07/12/2026. |

**A prova de ponta a ponta ainda está pendente.** Para concluí-la, falta instalar B com Cartão v1, publicar só Cartão v2 e ver **“Resumo da fatura”** no mesmo aparelho, registrando que as versões do APK e de Conta permaneceram iguais. Também falta medir no celular o efeito da atualização sobre franquia, armazenamento e tempo de abertura. [Critérios de aceitação e estado de cada teste](docs/especificacao-modularizacao.md)

## Como reproduzir

### No computador, sem conta do sandbox

Use Node.js 22.18 ou compatível e npm 10. Execute os comandos na raiz do repositório. Cada exercício responde a uma pergunta diferente.

**1. Os módulos conseguem funcionar separadamente?** Instale as dependências e rode as verificações abaixo.

```sh
npm ci
npm run architecture
node --test scripts/tests/module-boundaries.check.cjs
npm run test:federation
npm test -- --runInBand
```

O primeiro comando de arquitetura imprime o grafo de dependências. Procure as ligações do app com Conta e com Cartão e a ligação do módulo remoto com Cartão. O teste seguinte tenta adicionar uma ligação proibida entre os domínios. As suítes usam dados de teste e verificam o comportamento das telas e do carregador.

**2. O que exatamente é publicado?** Compile Cartão v2 e inicie o servidor local.

```sh
npm run card:bundle -- 2
npm run card:serve -- 2
```

Abra `http://127.0.0.1:4318/release.json` no navegador. Você verá `version: 2`, `contract: 1` e a lista `files` com os dois arquivos. Os mesmos dados ficam em `dist/card/v2/release.json`. Esse exercício termina com o código disponível para download. Pode encerrar o servidor com **Ctrl+C**. [Script de publicação](scripts/card-release.cjs)

**3. O que cada build carrega?** Compile o JavaScript das três variantes, uma de cada vez.

```sh
npm run android:bundle -- A
npm run android:bundle -- B
npm run android:bundle -- C
```

Leia o resumo de cada comando. Os campos `account` e `card` indicam quais telas estão no app. `federation` indica a presença do carregador federado. `jsBytes` mede somente o `index.bundle`. Em C, espere `card: false` e `federation: true`. Para reproduzir os valores da tabela, use a revisão indicada na medição e `https://example.invalid` como `EXPO_PUBLIC_API_BASE_URL` nas três compilações. Os arquivos para conferir os tamanhos ficam em `dist/compilation/A`, `B` e `C`. Para medir a instalação no Android, gere o APK. [Script de compilação e inspeção](scripts/android-bundle.cjs)

### No Android, com acesso autorizado ao sandbox

O projeto usa React Native 0.88.1, Expo SDK 58 e Re.Pack 5.5.0. Instale as dependências com `npm ci` e prepare a coleção local conforme o guia. O CPF e a senha de teste ficam em `username` e `password`. A ponte de login roda no computador e usa os parâmetros privados da integração. Depois do login, o app guarda o token no SecureStore do aparelho. [Como configurar a coleção do Postman](materiais/README.md)

<details>
<summary><strong>Para ver saldo e faturas no Expo Go</strong></summary>

Use Expo Go compatível com o SDK 58 e conecte um Android autorizado ao ADB, a ferramenta que liga o computador ao aparelho. Confira a conexão com `adb devices`. Se houver mais de um transporte, defina `ANDROID_SERIAL` para o aparelho escolhido. Execute os comandos na raiz do repositório.

```sh
adb reverse tcp:4317 tcp:4317
npm run sandbox -- --expo
```

Mantenha esse terminal aberto. Em outro, encaminhe a porta informada pelo Metro, o servidor de desenvolvimento. Se for 8081, execute `adb reverse tcp:8081 tcp:8081` e abra `exp://127.0.0.1:8081` no Expo Go. Entre, toque em **Minha Conta**, confira o saldo e um lançamento. Volte à Home e abra **Meus Cartões → Faturas anteriores**. O Expo Go abre Cartão localmente. Para observar a mudança de título ao publicar v2, use o APK B no roteiro seguinte.

Se preferir conectar computador e celular pelo mesmo Wi-Fi, execute `npm run sandbox -- --expo --lan` e leia o QR code. Nesse modo o login passa pela rede local de desenvolvimento via HTTP. Em computadores com várias interfaces, `SANDBOX_LAN_IP` seleciona o IPv4 do Wi-Fi.

</details>

<details>
<summary><strong>Para investigar a troca de Cartão v1 por v2 no APK B</strong></summary>

O ambiente usado no hackathon incluía JDK 21, Gradle Wrapper, Android SDK 37, Build Tools 37.0.0, NDK 27.1.12297006, CMake 3.22.1 e ADB. Configure `ANDROID_HOME`, inclua `platform-tools` no `PATH` e autorize o Android. O identificador deste app é `com.guilhermeserafim.hackacredsystem`. Se você usou um APK anterior à mudança de identificador, o Android guarda os dois como apps separados e pede um novo login neste. Use um aparelho ou perfil de teste com instalação limpa, para começar sem módulos de Cartão em cache.

1. Mantenha a API acessível e o servidor de módulos da porta 4318 desligado. No computador, prepare o APK, instale-o e inicie a ponte de login.

   ```sh
   npm run android:release -- B
   adb install dist/apk/credsystem-B.apk
   adb reverse tcp:4317 tcp:4317
   adb reverse tcp:4318 tcp:4318
   npm run sandbox
   ```

2. Abra o app instalado, entre e toque em **Meus Cartões**. Registre a v1 embutida com uma captura da tela e volte à Home. Guarde o identificador do código de Conta com `git rev-parse HEAD:packages/conta`. No Android, `adb shell pm path com.guilhermeserafim.hackacredsystem` informa o caminho do APK instalado. Use `adb shell sha256sum CAMINHO_DO_APK`, substituindo o marcador pelo caminho de `base.apk`, sem o prefixo `package:`.
3. Em outro terminal, execute `npm run card:bundle -- 2` e `npm run card:serve -- 2`. Com uma rede que o Android classifique como não tarifada, abra **Meus Cartões**, aguarde o download, volte à Home e abra a tela novamente.
4. Registre `version` no manifesto `release.json` e procure o título **“Resumo da fatura”** no celular. Reabra **Minha Conta** e consulte o extrato. Compare a soma SHA-256 do APK com a do passo 2. O título visível mostra qual tela abriu, e a mesma soma confirma que o binário com Conta continua idêntico. Para medir A e C no mesmo aparelho, `android:release` também aceita essas duas letras. [Protocolo de publicação e falhas](docs/especificacao-modularizacao.md)

</details>

## Onde aprofundar

- **Para entender o que conta como prova**, leia a especificação. Cada código `MOD-xx` identifica um cenário de aceitação. Por exemplo, `MOD-03` exige ver o novo título no mesmo APK e `MOD-06` exige preservar a tela funcional se faltar espaço durante a atualização. Os ADRs registram por que escolhi esses comportamentos. A especificação descreve como verificá-los. [Especificação e critérios de aceitação](docs/especificacao-modularizacao.md)
- **Para alterar o app**, comece pelas [rotas](app), siga até [Conta](packages/conta) ou [Cartão](packages/cartao) e use o [mapa de responsabilidades](docs/arquitetura.md) para localizar as consultas e os testes.
- **Para comparar com outro produto**, a Teamworks já distribuía sete miniapps como pacotes npm, mas as mudanças ainda esperavam pela publicação do app principal. A Callstack relata que separar a entrega reduziu o tempo de publicação de um miniapp de um a dois dias para cerca de dez minutos. Neste projeto, medi o tamanho dos arquivos e documentei como medir a experiência no Android. [Estudo da Teamworks pela Callstack](https://www.callstack.com/case-studies/accelerating-teamworks-mobile-delivery-with-re-pack-and-module-federation)
- **Para rastrear a evidência**, consulte os resultados do projeto. A edição pública parte da revisão `5bd6473` do projeto do hackathon. Os registros de 05/12/2026 identificam as revisões originais usadas em cada medição. [Resultados do projeto](docs/resultados-e-caso-teamworks.md) · [Índice de engenharia](docs/README.md)
