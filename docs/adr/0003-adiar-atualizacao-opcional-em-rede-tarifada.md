# ADR 0003 — Adiar a atualização opcional de Cartão em rede tarifada

**Status** · Aceito em 05/12/2026.

Quando o Android indicar que a rede ativa é tarifada e houver uma versão funcional de Cartão no aparelho, o app deve abrir **Meus Cartões** com essa versão e consultar a API para mostrar a fatura atual. O carregador deve adiar o download automático da atualização visual. A consulta da fatura segue sem pedir autorização para atualizar o módulo. [Cartão v1 embutido no build B](0002-embutir-cartao-v1-no-app-principal.md)

**Motivo.** Quem abre a fatura precisa consultar os dados naquele momento. Baixar código opcional consome parte da franquia e perguntar sobre esse download introduz uma etapa na consulta. A consequência de adiar é que a pessoa continua vendo o visual anterior enquanto usar uma rede tarifada.

**Retomada.** Antes de iniciar o download, consulte a classificação da rede ativa informada pelo Android. Na próxima verificação em uma rede que o Android classifique como não tarifada, o carregador pode baixar a atualização compatível. O primeiro download de C, quando ainda não há módulo local, é uma situação distinta da atualização opcional. [Classificação da rede no Android](https://developer.android.com/develop/connectivity/network-ops/reading-network-state)
