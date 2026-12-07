# Por que separar Conta e Cartão

Na apresentação de 5 de dezembro de 2026, a Credsystem relatou manter cerca de **100 aplicativos de parceiros**. Uma mudança compartilhada, como alterar a apresentação da fatura, podia levar à submissão de novas versões de vários apps e à espera pela aprovação das lojas. O número descreve a situação relatada naquele evento.

Para o tempo disponível no hackathon, a organização concentrou a avaliação em **como as equipes construíam os módulos**. A Home precisava abrir Conta e Cartão. A banca queria ver onde terminava a responsabilidade de cada domínio e como um deles poderia evoluir sem exigir alterações no outro. A distribuição de uma atualização remota era uma forma de demonstrar essa independência. [Síntese dos critérios](../DESAFIO.md#arquitetura-e-modularização)

Guilherme Serafim manteve a sessão e as rotas no app principal. Conta e Cartão recebem do app uma função de consulta autenticada e uma ação de retorno. Para demonstrar a evolução independente, o autor escolheu uma mudança de apresentação da fatura que podia ser distribuída com o código de Cartão. O fluxo de consulta foi verificado em um Android físico pelo Expo Go. A ativação de Cartão v2 em um app de release permanece como cenário de aceitação. [Decisão de arquitetura](adr/0001-publicar-cartao-independentemente-do-app.md) · [Evidências do projeto](resultados-e-caso-teamworks.md)
