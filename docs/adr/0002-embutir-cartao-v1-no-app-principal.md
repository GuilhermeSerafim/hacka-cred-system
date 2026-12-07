# ADR 0002 — Incluir Cartão v1 na instalação do app principal

**Status** · Aceito em 05/12/2026.

O build B é o app principal da apresentação. Inclua uma versão funcional de Cartão na instalação. No primeiro toque em **Meus Cartões**, abra a tela com o código local e consulte a API para exibir os dados atuais. Use a federação para distribuir atualizações compatíveis do módulo. [Arquitetura do app principal](0001-publicar-cartao-independentemente-do-app.md)

**Motivo.** Consultar o cartão é uma das duas jornadas centrais do desafio. Incluir a tela evita que o primeiro acesso dependa da disponibilidade do servidor de módulos ou consuma dados móveis para baixar código naquele momento.

**Custo e alternativa.** Todos os clientes recebem os bytes de Cartão na instalação, inclusive quem usa apenas Conta. O build C transfere esse custo para o primeiro uso de Cartão. Use C e o build tradicional A como referências para medir o tamanho da instalação, o tráfego e o tempo de abertura. [Comparação dos builds](../resultados-e-caso-teamworks.md#espaço-no-android-e-primeiro-acesso-à-fatura)
