# ADR 0001 — Usar Re.Pack com Module Federation no app Android principal

**Status** · Aceito em 05/12/2026.

## Decisão

O app Android principal deve usar Re.Pack com Module Federation. O app hospeda os módulos e carrega Cartão por sua entrada pública. Uma mudança de apresentação da fatura compatível com a versão instalada deve poder chegar ao celular pela publicação de Cartão, preservando o binário do app e a versão de Conta.

## Escopo e critério de sucesso

Instale o app principal em um Android e registre as versões do app, de Conta e de Cartão. Com os servidores de desenvolvimento desligados, publique Cartão v2 e reabra **Meus Cartões** pela Home no mesmo celular. A tela deve exibir a nova apresentação dos mesmos dados. A API continua responsável pelo valor da fatura. [Cenário MOD-03](../especificacao-modularizacao.md)

A entrega exige um grafo gerado a partir das dependências da revisão apresentada e a saída de uma verificação que bloqueie um import direto entre Conta e Cartão. Entregue três builds Android de release equivalentes. A integra os dois domínios, B usa federação com Cartão v1 embutido e C usa federação com Cartão sob demanda. Registre os tamanhos de download e armazenamento, o tráfego de rede e os tempos de primeiro acesso e reabertura. [Protocolo dos builds A, B e C](../resultados-e-caso-teamworks.md#espaço-no-android-e-primeiro-acesso-à-fatura)

## Contrato entre o app e os módulos

| Componente | Responsabilidade |
|---|---|
| App principal | Autenticar, manter a sessão, exibir a Home e encaminhar cada rota à entrada pública do domínio. Fornecer aos domínios uma forma de fazer consultas autenticadas. |
| Conta | Expor a tela Minha Conta e controlar a consulta e a apresentação de saldo e lançamentos. |
| Cartão | Expor a tela Meus Cartões e controlar a consulta e a apresentação da fatura e das movimentações. |

Mantenha Conta e Cartão em pacotes independentes no mesmo repositório. Cada domínio deve executar com o outro ausente e acessar a sessão pela interface fornecida pelo app. O módulo remoto deve ser compatível com as capacidades nativas do binário instalado. [Module Federation no Re.Pack](https://re-pack.dev/docs/features/module-federation)

## Motivo e alternativas

A Credsystem relatou cerca de 100 apps de parceiros. Uma mudança comum pode exigir nova submissão de cada app às lojas. O hackathon avalia principalmente a construção dos módulos. A demonstração adicional verifica qual parte a equipe precisa publicar quando muda a fatura. [Reunião](../contexto-apresentacao.md) · [Síntese dos critérios](../../DESAFIO.md#arquitetura-e-modularização)

| Caminho considerado | O que acontece quando só a fatura muda |
|---|---|
| Federação restrita aos builds experimentais | Isola os riscos de integração, mas a equipe que mantém o app principal ainda precisaria de uma entrega conjunta para distribuir a nova fatura. |
| Pacotes locais integrados no build | A dupla pode desenvolver e testar Cartão sozinho. Para distribuir a mudança, precisa gerar uma nova entrega do app. É o caminho com menos peças para operar. |
| Pacotes locais com atualização OTA do app | Uma atualização de JavaScript compatível pode chegar ao celular já instalado. O app inteiro continua sendo a unidade de publicação. [Como funciona o Expo Update](https://docs.expo.dev/eas-update/how-it-works/) |
| Pacotes com Module Federation | A dupla pode publicar apenas o artefato de Cartão. Passa a responder também pela compatibilidade entre versões, pelo download e pela recuperação em caso de falha. |

Uma interface dirigida pelo servidor permite reorganizar componentes que o app instalado já sabe renderizar. A experiência da Teamworks é referência para a publicação de código por domínio. Os números dessa equipe têm atribuição própria no [estudo de caso](../resultados-e-caso-teamworks.md).

## Consequências no Android

Um app tradicional que já entrega Conta e Cartão também inclui o código dessas telas. Nesse cenário, o custo incremental da federação depende do runtime, de como os arquivos são empacotados e de possíveis cópias de bibliotecas ou imagens. Dentro da arquitetura federada, embutir Cartão v1 transfere parte do custo do primeiro acesso para a instalação de todos. Após baixar Cartão v2, a v1 embutida continua no binário até sua substituição. A dupla ainda não mediu esses custos.

Com Cartão v1 embutido, a primeira abertura da interface independe do servidor de módulos. Com Cartão sob demanda, quem usa apenas Conta evita esse download, e o primeiro acesso a Cartão depende da rede. Uma política por parceiro exige dados de uso de Cartão, custo instalado e latência. A inclusão de Cartão no pacote precisa ser definida ao gerar o build. Ocultar o atalho depois da instalação mantém o código no aparelho. [Comparação de builds e mitigações](../resultados-e-caso-teamworks.md#espaço-no-android-e-primeiro-acesso-à-fatura)

### Regra de recuperação por falta de espaço

O componente do app que atualiza Cartão deve preservar a última versão funcional enquanto grava a atualização. Mantenha os novos arquivos separados dos ativos. Se faltar espaço antes ou durante a gravação, descarte apenas os arquivos incompletos dessa tentativa e mantenha a seleção da versão anterior, inclusive ao reabrir o app. Só conclua a troca após validar a nova versão e confirmar que a tela abre. A regra vale para B e para C quando já houver Cartão local. No primeiro download de C, uma falha deve permitir voltar à Conta e tentar de novo. A API continua necessária para consultar o valor atualizado.

O teste de recuperação deve confirmar o acesso à fatura e ao extrato após a falha de gravação. Acompanhe as evidências na especificação. [Cenário MOD-06](../especificacao-modularizacao.md) · [Armazenamento privado no Android](https://developer.android.com/training/data-storage/app-specific)
