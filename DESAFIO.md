# O desafio do hackathon Credsystem

Esta síntese reúne as regras de avaliação apresentadas pela Credsystem no hackathon de 5 de dezembro de 2026. A tarefa era construir um aplicativo de serviços financeiros em React Native 0.80 ou superior, consumir o sandbox da organização e demonstrar as jornadas de Conta e Cartão em um celular Android. A apresentação do app e da arquitetura durava três minutos.

## Fluxo esperado

1. **Abertura e login.** Exibir a identidade do app e pedir CPF e senha. Durante a autenticação, mostrar o carregamento. Se os dados forem inválidos, informar o erro e permitir outra tentativa.
2. **Home.** Depois do login, apresentar os dados da API e dar acesso a **Minha Conta** e **Meus Cartões**. Os atalhos secundários podiam ser representados visualmente.
3. **Minha Conta.** Mostrar a identificação da conta, o saldo, os atalhos e os lançamentos.
4. **Meus Cartões.** Mostrar os dados do cartão, seus atalhos e as movimentações.

O design, os estados de tela e a navegação deveriam seguir a referência visual disponibilizada no evento e se adaptar a diferentes tamanhos de tela Android. A organização aceitava Expo ou React Native CLI e permitia demonstrar o app no celular em modo de desenvolvimento, por build local ou por APK.

## Arquitetura e modularização

A modularização era o principal diferencial técnico. A banca avaliava quem é responsável por cada jornada, como o app se comunica com os módulos, quem controla as rotas e quais dependências atravessam a fronteira entre Conta e Cartão. O regulamento aceitava Module Federation, pacotes desacoplados em monorepo ou outra estratégia que demonstrasse essas propriedades. Guilherme Serafim organizou Conta e Cartão em pacotes locais e implementou a publicação independente do código de Cartão. [Arquitetura do aplicativo](docs/arquitetura.md)

## Critérios de avaliação

| O que a banca avaliava em 05/12 | Pontos |
|---|---:|
| Fidelidade visual e estados da interface | 20 |
| Organização e manutenção do código | 20 |
| Separação e contratos entre Conta e Cartão | 20 |
| Funcionamento das jornadas e integração com a API | 20 |
| README e reprodutibilidade | 10 |
| Apresentação e demonstração no celular | 10 |

A avaliação principal somava 100 pontos. A adaptação a diferentes telas Android servia como desempate. Os bônus elevavam o máximo a 115 pontos. O Firebase App Distribution valia 5 pontos pela distribuição de um app funcional à banca com instruções de instalação.

### Independência avançada dos módulos (10 pontos)

A organização previa até 10 pontos extras por evidências de independência. Entre as demonstrações aceitas estavam abrir um domínio isoladamente, carregá-lo pelo app em tempo de execução, mostrar seu contrato público, verificar a ausência de imports diretos entre domínios ou manter a outra jornada disponível após uma falha. [Cenários de aceitação do aplicativo](docs/especificacao-modularizacao.md)

## README da entrega

A entrega exigia o código na branch `main` e um README que permitisse a outra pessoa instalar as dependências, configurar o ambiente, rodar o app e testar as jornadas no Android. O documento também devia registrar versões, organização do código, estratégia de modularização, decisões e limitações conhecidas. O acesso à distribuição de testes deveria ser explicado quando utilizado. [Guia de execução](README.md)
