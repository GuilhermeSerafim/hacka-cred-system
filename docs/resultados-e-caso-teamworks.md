# Resultados do aplicativo e o caso Teamworks

Use este documento para reproduzir as verificações e citar resultados na apresentação. A Credsystem relatou que uma mudança comum pode exigir nova submissão de cerca de 100 apps de parceiros. A demonstração em Android deve identificar o que foi publicado para a nova fatura chegar ao celular. [Relato da organização](contexto-apresentacao.md) · [Critérios de avaliação](../DESAFIO.md)

Ao registrar um resultado, indique **o que mudou (X)**, **qual medida sustenta a afirmação (Y)** e **como o resultado foi obtido (Z)**. [Referência do formato](https://harbert.auburn.edu/blogs/school-of-accountancy/better-resume-formula.html)

## Referência externa — Teamworks

A Teamworks já distribuía sete miniapps como pacotes npm. Uma alteração em um deles ainda precisava esperar o ciclo de publicação do aplicativo principal. A Callstack relata dois resultados depois que a equipe separou a entrega do app principal da entrega dos miniapps. [Estudo de caso da Callstack](https://www.callstack.com/case-studies/accelerating-teamworks-mobile-delivery-with-re-pack-and-module-federation)

| Resultado (X) | Medida publicada (Y) | Mudança realizada (Z) |
|---|---|---|
| A Teamworks encurtou o tempo entre alterar o código e publicar um miniapp. | De 1–2 dias para cerca de 10 minutos. | Adotou Re.Pack e Module Federation e separou os processos de publicação do app principal e dos miniapps. |
| A equipe passou a disponibilizar alterações com mais frequência em homologação (*staging*). | De uma publicação semanal para várias por dia. | Usou distribuição a partir do Git com Zephyr Cloud e fluxos de entrega distintos para miniapps e app principal. |

A primeira medida descreve o trabalho da Teamworks até a publicação. Meça a espera ao abrir a fatura e o consumo da franquia no Android da apresentação.

## Resultados do hackathon

As evidências abaixo vêm do repositório original de entrega do hackathon e foram registradas em 05/12/2026. O histórico Git desta edição pública começa com uma cópia do projeto. Para consultar uma revisão histórica, execute `git show --stat <hash>` em um clone do repositório original. Por exemplo, `git show --stat 351b182` exibe as alterações da verificação de dependências.

| Resultado (X) | Evidência observada (Y) | Método de verificação (Z) |
|---|---|---|
| O sandbox respondeu às consultas de Home, Conta e Cartão. | As 8 operações da coleção retornaram HTTP 200 em uma execução em 05/12/2026. | A execução autenticou no sandbox e usou o token nas consultas de Home, cartões, detalhe de cartão, faturas anteriores, conta, saldo e transações. [Modelo público da coleção](../materiais/colecao-postman-digital-banking.example.json) |
| As duas jornadas abriram na mesma sessão em um Android físico (MOD-01). | Login → Home → Minha Conta → Home → Meus Cartões → Faturas anteriores. O saldo, o nome do cartão, o limite disponível e um total do histórico coincidiram com as respostas do sandbox. | O teste de 05/12/2026 rodou a versão de desenvolvimento no Expo Go 58.0.5, em um aparelho 23122PCD1G com Android API 33, via ADB sem fio. Conta corresponde a `aab57ac` e Cartão a `09577ff`. As comparações ocorreram em memória, com os dados da coleção. |
| A verificação de dependências cobriu as fronteiras entre os domínios (MOD-02). | O grafo identificou app → Conta, app → Cartão e remoto → Cartão. As cinco verificações automatizadas passaram, incluindo imports proibidos nos dois sentidos e o retorno de erro do comando. | O grafo foi gerado com `npm run architecture` e as regras foram exercitadas por `node --test scripts/tests/module-boundaries.check.cjs`. A regra e os casos reproduzíveis estão em `351b182`. |
| A nova apresentação da fatura compilou como código distribuível de Cartão. | A primeira compilação remota gerou 21.943 bytes para v1 e 22.248 bytes para v2, somando container e chunk em cada versão. | Re.Pack produziu os dois conjuntos em `dist/card`. Esses tamanhos correspondem a JavaScript em disco. O custo de transferência, o APK e o efeito no tempo de abertura exigem medição separada. |

## Medições pendentes no Android

Na variante C, `index.bundle` totalizou **1.647.070 bytes**. A inspeção confirmou as duas origens de rede, a tela de Conta, o carregador e a fonte usada pela tela remota. O código de `CardScreen` ficou fora do host C. Os mapas das variantes B e C correspondem aos arquivos de aplicação na revisão `66c2ace`. O JavaScript descomprimido de B ficou **10.422 bytes maior** que o de C. Para reproduzir, execute `npm run android:bundle -- B` e `npm run android:bundle -- C`. O espaço instalado segue pendente de medição.

Na recompilação dos remotos de Cartão, v1 totalizou **21.959 bytes** e v2 **22.264 bytes**. O servidor local entregou os dois arquivos de v2 e a verificação confirmou os tamanhos e os hashes do manifesto. O host B gerou **1.657.492 bytes** em `index.bundle`. A inspeção encontrou as duas origens públicas de rede, as duas telas e o carregador federado. As fontes de aplicação mapeadas no bundle B correspondem à árvore de `8a14850`. O host A gerou **1.615.368 bytes** em uma revisão anterior da inicialização. Uma medição causal entre variantes exige a mesma revisão e as mesmas condições. O tamanho de `index.bundle` é apenas JavaScript descomprimido em disco.

Para medir os corpos das respostas da API separadamente, execute `node scripts/api-measure.cjs`, encaminhe a porta com `adb reverse tcp:4319 tcp:4319` e defina `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:4319` antes de compilar **cada** variante. O servidor informa a categoria, o status e os bytes do corpo retornado. Cabeçalhos, upload e TLS ficam fora dessa contagem. Para o código remoto, use os registros de `npm run card:serve`. Registre manifesto e código separadamente.

| Cenário da especificação (X) | O que registrar (Y) | Como medir (Z) |
|---|---|---|
| MOD-03 · Publicação de Cartão | Versão do app, de Conta e de Cartão antes e depois. Número de reinstalações. | No mesmo Android, com os servidores de desenvolvimento desligados, mostrar a fatura v1, promover somente Cartão v2 e reabrir a tela. Registrar a mudança visível e os identificadores dos três artefatos. |
| MOD-05 · Reabertura da fatura | KB de código transferidos na atualização e na reabertura. Medir separadamente os dados da API. | No mesmo aparelho e tipo de rede, capturar o tráfego ao receber v2 e ao voltar à tela com essa versão em cache. Registrar também o tempo do toque até o valor da fatura aparecer. |
| MOD-04 e MOD-06 · Recuperação | Versão de Cartão aberta após cada falha, resultado da consulta de Conta e temporários restantes. | Em execuções distintas, interromper o download, oferecer uma versão incompatível e simular falta de espaço. Manter a API acessível. Conferir a fatura anterior e o extrato em cada execução. |

Após a demonstração, registrar o commit, o modelo do aparelho, a condição de rede e o resultado observado em cada cenário.

## Espaço no Android e primeiro acesso à fatura

**Estado em 05/12/2026.** O custo no aparelho continua em aberto. Uma inspeção de `assets/` na revisão `52f6d5f` encontrou cinco ícones PNG que somam 2.980 bytes e uma splash de 16.053 bytes. São 19.033 bytes nos arquivos-fonte. O empacotamento pode comprimir ou repetir esses recursos. A reprodução dessa contagem usa `git ls-tree -r -l 52f6d5f -- assets`.

### O que comparar

**MOD-07 é obrigatório para a entrega.** Produza três builds Android de **release** a partir da mesma revisão, com as mesmas telas, assets, arquitetura de CPU e opções de otimização. Mantenha Conta embutida em todos. Use o app de release do projeto em instalação limpa para cada variante. O Expo Go tem um binário próprio e seu tamanho não estima o da entrega. [Critérios de entrega no ADR 0001](adr/0001-publicar-cartao-independentemente-do-app.md)

| Build | O que chega na instalação | Pergunta que a comparação responde |
|---|---|---|
| A · Tradicional | Conta e Cartão v1 integrados ao app | Quanto já custava entregar as duas jornadas? |
| B · App principal da apresentação | Conta, suporte à federação e Cartão v1 funcional embutido | **B − A** mede a diferença total de empacotamento entre as arquiteturas com a mesma funcionalidade inicial. [ADR 0002](adr/0002-embutir-cartao-v1-no-app-principal.md) |
| C · Federado com Cartão sob demanda | Conta e o mesmo suporte à federação. O código específico de Cartão chega no primeiro uso. | **B − C** mede quanto custa incluir Cartão na instalação de todos. O teste de primeiro acesso mede a espera de quem precisa baixá-lo. |

| Medida pendente | Procedimento reproduzível |
|---|---|
| Download inicial em MB | Para APKs distribuídos diretamente, registrar o tamanho dos arquivos entregues ao mesmo Android. Para entrega via Play, estimar o download comprimido do conjunto de APKs específico do aparelho com `bundletool get-size total` e a mesma especificação de dispositivo. Comparar as variantes pelo mesmo canal. [Android bundletool](https://developer.android.com/tools/bundletool) |
| Espaço no aparelho em MB | Em **Configurações → Apps → aplicativo → Armazenamento**, registrar o total após a instalação limpa, após abrir v1 e após ativar v2 e concluir a limpeza. Nas variantes federadas, registrar também os bytes dos arquivos da atualização durante o download e a ativação para identificar o pico temporário. Em A, usar a atualização convencional do app se a comparação incluir v2. [Armazenamento do app no Android](https://developer.android.com/reference/android/app/usage/StorageStats) |
| Primeiro toque e reabertura | Com a mesma sessão, API e rede, cronometrar do toque em **Meus Cartões** até a interface aparecer e até aparecer o valor da fatura. Repetir com Cartão já disponível. Registrar separadamente os bytes do módulo, da consulta de versão e da API. Registrar também o tráfego de uma sessão que só abre Conta. |

### Registro comparativo de MOD-07

Identifique o commit comum, os três artefatos, o aparelho, a versão do Android, a rede e o canal de instalação. Preencha os valores observados e vincule os registros usados na medição. Um zero significa que a medição ocorreu e retornou zero. Para etapas que não existem em uma variante, use **não se aplica**.

| Medida | A · Tradicional | B · Embutido | C · Sob demanda |
|---|---|---|---|
| Download da instalação (MB) | A medir | A medir | A medir |
| Espaço após instalação, após primeiro acesso e após atualizar para v2 (MB) | A medir | A medir | A medir |
| Pico temporário durante a troca do módulo (MB) | Não se aplica | A medir | A medir |
| Primeiro toque até a interface e até o valor da fatura (s) | A medir | A medir | A medir |
| Reabertura até a interface e até o valor da fatura (s) | A medir | A medir | A medir |
| Tráfego de código, consulta de versão e API (KB por etapa) | A medir | A medir | A medir |

Calcule B − A e B − C para cada medida comparável usando os valores na mesma unidade. Registre os resultados junto à tabela e indique qualquer diferença de condição entre as execuções.

### Verificações de armazenamento e de rede

MOD-06, a comparação A/B/C e o adiamento de atualizações opcionais em rede tarifada são requisitos da entrega. [Decisão sobre rede tarifada](adr/0003-adiar-atualizacao-opcional-em-rede-tarifada.md)

**Teste de falta de espaço (MOD-06).** Durante o download de v2, faça a gravação retornar falta de espaço depois de já existir um arquivo parcial. Observe o identificador da versão ativa e os arquivos temporários antes da falha e após reiniciar o app. Abra a fatura e o extrato com a API disponível. Registre o pico de armazenamento. Repita com espaço insuficiente desde o início. Faça também uma execução bem-sucedida para conferir a remoção de temporários e versões baixadas obsoletas. A v1 embutida em B continua no binário. [Cenário completo](especificacao-modularizacao.md) · [Armazenamento no Android](https://developer.android.com/training/data-storage/app-specific#query-free-space)

**Teste de rede tarifada (MOD-08).** Disponibilize Cartão v2 e abra a fatura no build B com v1 local, a API acessível e a rede classificada como tarifada no Android. Registre a versão que abriu, o valor retornado pela API e os bytes de código da atualização. O esperado é v1, a fatura atual e zero bytes de código de v2. Registre separadamente a consulta de versão. Em rede não tarifada, repita a verificação e registre o download e a ativação de v2. [Classificação de rede no Android](https://developer.android.com/develop/connectivity/network-ops/reading-network-state)

Para medir o primeiro acesso do build C sem Cartão local, use o fluxo de download sob demanda e registre o tamanho da transferência. Esse resultado pertence à comparação A/B/C (MOD-07).

Em uma execução separada, limpe apenas o cache descartável do app. Verifique qual versão local continua disponível. Se a única versão disponível for a v1 embutida em B, a fatura deve abrir com ela. Se C estiver sem versão local, reproduza o fluxo de primeiro download.

**Diagnóstico de duplicação.** Abra o APK de release no APK Analyzer para localizar os arquivos de maior peso. Se Cartão vier do servidor, inspecione também o artefato remoto entregue ao aparelho. Use o relatório do empacotador (por exemplo, Rsdoctor com Re.Pack) para localizar bibliotecas repetidas e compare os arquivos de imagem por conteúdo. Escolha uma duplicação, verifique se as versões são compatíveis, elimine a cópia e repita o mesmo build na mesma configuração. Registre a diferença no download inicial e nos bytes do primeiro acesso a Cartão. Abra a fatura tanto isoladamente quanto a partir da Home. [APK Analyzer](https://developer.android.com/studio/debug/apk-analyzer) · [Análise de bundles](https://re-pack.dev/docs/guides/bundle-analysis)

Ao apresentar uma medição, identifique os builds usados. B e C comparam o custo de garantir o primeiro acesso à interface. A e B comparam o custo da federação quando as duas jornadas já vinham instaladas. Em 05/12/2026 ainda não havia medição desses valores nem dados da frequência de uso por parceiro. [Escopo do ADR 0001](adr/0001-publicar-cartao-independentemente-do-app.md)

## O que mostrar sobre o monorepo nos três minutos

O grafo e o bloqueio de imports foram verificados em `351b182`. Execute `npm run architecture` para reproduzir o grafo e `node --test scripts/tests/module-boundaries.check.cjs` para reproduzir as violações. A seleção automática de testes afetados por um diff continua sem medição. [Recursos das ferramentas](https://monorepo.tools/#best-in-class) · [Comparação por categoria](https://monorepo.tools/compare) · [Critérios da banca](../DESAFIO.md#critérios-de-avaliação)

| Ganho no desenvolvimento | Evidência para usar na apresentação |
|---|---|
| Entender quem depende de quem (*Understandable*) | Mostrar o grafo gerado das dependências da versão entregue. Apontar onde o app integra os dois domínios e conferir se existe alguma dependência direta entre Conta e Cartão. |
| Preservar a independência nas próximas mudanças (*Manageable*) | Tentar um import direto de Conta em Cartão e outro de Cartão em Conta em alterações de teste. Registrar os comandos e a saída da verificação mostrando que cada tentativa foi bloqueada. |
| Evitar trabalho repetido (*Fast*) | Se houver detecção de projetos afetados, alterar apenas a fatura e registrar quantas suítes foram selecionadas do total. Repetir com uma alteração no contrato compartilhado para conferir se os consumidores entram na seleção. |

Na apresentação, mostre as capacidades reproduzidas na revisão demonstrada. Para comprovar a publicação independente, mostre Cartão v2 no celular e os identificadores do app e de Conta. Para afirmar economia de dados do cliente, cite os KB medidos no Android. Para afirmar economia de tempo de desenvolvimento, apresente uma comparação cronometrada de tarefas equivalentes.
