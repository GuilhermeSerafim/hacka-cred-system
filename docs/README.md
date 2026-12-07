# Guia de engenharia

O app Android atende duas jornadas depois do login. Em **Minha Conta**, o cliente consulta saldo e lançamentos. Em **Meus Cartões**, consulta o cartão e suas movimentações. O app principal deve usar Re.Pack com Module Federation para carregar uma versão compatível de Cartão publicada separadamente. A demonstração percorre essa jornada no mesmo app usado para login e consulta de Conta.

| Para responder a esta pergunta | Consulte |
|---|---|
| Estou chegando ao projeto. Como o app, Conta e Cartão se conectam e onde altero cada um? | [Como organizamos a arquitetura da Dupla 7](arquitetura.md) |
| Quais telas e estados a organização pediu no Android? | [Síntese do fluxo esperado](../DESAFIO.md#fluxo-esperado) |
| Qual problema de publicação motivou o desafio? | [Síntese da apresentação da Credsystem](contexto-apresentacao.md) |
| Quem cuida da sessão, quem controla a fatura e como a mudança chega ao celular? | [ADR 0001 · Publicação de Cartão](adr/0001-publicar-cartao-independentemente-do-app.md) |
| Qual build vai ao celular da banca e o que acontece no primeiro toque em Meus Cartões? | [ADR 0002 · Cartão v1 embutido no build B](adr/0002-embutir-cartao-v1-no-app-principal.md) |
| Como consultar a fatura em rede tarifada quando existe uma atualização visual? | [ADR 0003 · Adiar a atualização opcional de Cartão](adr/0003-adiar-atualizacao-opcional-em-rede-tarifada.md) |
| Como conferir se uma mudança preserva a experiência de Conta e Cartão? | [Especificação de modularização e cenários MOD](especificacao-modularizacao.md) |
| O que já foi observado e como repetir uma medição? | [Resultados da dupla, referência Teamworks e procedimentos](resultados-e-caso-teamworks.md) |
| Quando ocorrem os checkpoints e a entrega? | [Cronograma](cronograma.md) |

Ao alterar a fatura, localize o cenário correspondente na especificação. Consulte o ADR para identificar o contrato que a mudança afeta. Depois da execução, registre o ID do cenário, a revisão e o resultado no documento de evidências. O README de entrega deve identificar a arquitetura executada e dar os comandos para a banca reproduzir os fluxos. [Conteúdo exigido no README](../DESAFIO.md#readme-da-equipe)
