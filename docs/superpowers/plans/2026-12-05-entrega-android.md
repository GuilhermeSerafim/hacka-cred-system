# Plano de implementação da entrega Android

**Objetivo.** Abrir Login, Home, Minha Conta e Meus Cartões no mesmo Android, com dados do sandbox e atualização independente de Cartão.

**Desenho aprovado.** O app Expo SDK 58 controla sessão e navegação. Conta e Cartão vivem em pacotes independentes e recebem do app a função autenticada `request<T>(path: string): Promise<T>` e a ação `onBack()`. O build B inclui Cartão v1. A atualização opcional aguarda rede não tarifada e uma falha de gravação preserva a versão funcional. [Especificação e critérios MOD-01 a MOD-08](../../especificacao-modularizacao.md)

## Execução em paralelo com TDD

- [x] **Conta** — Em `packages/conta`, testar primeiro a leitura de conta, saldo e transações com a função injetada. Implementar a tela, incluindo carregamento, lista vazia e erro recuperável. Exportar `AccountScreen` pela entrada do pacote. Executar os testes do domínio.
- [x] **Cartão** — Em `packages/cartao`, testar primeiro o cartão, a fatura e a recuperação de erro com a função injetada. Exportar `CardScreen` pela entrada do pacote. Conferir v1 local e a representação de v2 com os mesmos dados.
- [ ] **Distribuição Android** — Integrar Re.Pack com Module Federation ao host e à entrada pública de Cartão. Testar antes a escolha de versão, a rede tarifada e a falha de gravação. Produzir as variantes A/B/C e os comandos reproduzíveis, identificando qualquer limitação real do ambiente.
- [x] **Host e integração** — Em `app/`, `contexts/` e `lib/api/`, testar e implementar login, sessão, Home, rotas e chamadas autenticadas. Usar o contrato público dos pacotes. Testar os limites de dependência e gerar o grafo a partir do código.
- [ ] **Entrega** — Rodar Jest, TypeScript e lint, reproduzir o fluxo e registrar resultados observados. Incluir os comandos no README. Publicar commits por intenção na main. Medir A/B/C sob as mesmas condições e distinguir as execuções de desktop das evidências no Android.

Cada implementação começa por um teste que falha pelo comportamento ausente. Execute-o novamente após a correção e revise os limites do domínio antes da integração. Durante a revisão, verifique sessão expirada, erro da API, lista vazia, queda da rede e atualização sem espaço livre. As credenciais da coleção permanecem no material fornecido pela organização.

## Registro da execução

| Frente | Implementação e revisão | Evidência |
|---|---|---|
| Conta | `aab57ac` implementou identificação, saldo, lançamentos e retorno à Home. A revisão confirmou que o pacote recebe a sessão pela função de consulta e usa a navegação fornecida pelo app. | Quatro testes do domínio passaram. O saldo coincidiu com o sandbox no Android físico. |
| Cartão | `09577ff` implementou seleção de cartão, limite, fatura e histórico. A revisão confirmou que o histórico é buscado ao abrir a aba e que a tela usa apenas o contrato público. | O limite e um total de fatura coincidiram com o sandbox no Android físico. |
| Host e fronteiras | `7852e62` integrou o login, `f43bada` conectou as rotas e `30ee018` integrou os resumos da Home. `351b182` acrescentou o grafo e a regra de imports. | O telefone percorreu os dois domínios na mesma sessão. A verificação estática rejeitou dependências nos dois sentidos. |
| Distribuição | `b472cf7` integrou o host e os remotos ao Re.Pack. A v2 foi servida por HTTP local e seus arquivos foram conferidos contra o manifesto. | A publicação de v2 dentro do APK instalado e a comparação física A/B/C continuam como critérios de aceite. [Medições e resultados](../../resultados-e-caso-teamworks.md) |
