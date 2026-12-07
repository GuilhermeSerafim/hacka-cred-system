# Coleção do sandbox

A [coleção de exemplo](colecao-postman-digital-banking.example.json) contém oito requisições e usa `https://example.invalid`. Você pode importá-la para examinar o contrato. Para consultar dados, obtenha acesso ao sandbox com a organização.

## Configuração local

Se você recebeu a coleção original, salve uma cópia em `materiais/colecao-postman-digital-banking.json`. A ponte de login aceita o formato original. Se recebeu os valores de acesso separadamente, copie o modelo com este comando PowerShell, executado na raiz do repositório:

```powershell
Copy-Item materiais/colecao-postman-digital-banking.example.json materiais/colecao-postman-digital-banking.json
```

Na cópia local, preencha os campos `value` das variáveis `baseUrl` (URL HTTPS autorizada), `clientId`, `clientSecret`, `username` (CPF de teste) e `password`. A ponte lê o arquivo em disco, usa as credenciais do cliente no computador e recebe o CPF e a senha digitados no app. O Git ignora a coleção local e os arquivos Figma privados. Mantenha o modelo público livre de valores privados.

## Uso no Postman

1. Em **Import**, escolha a coleção local. Abra **Variables** e confira os valores para este ambiente.
2. Abra **Login** e clique em **Send**. O script grava o token de sessão na variável `token`. As outras requisições usam esse valor automaticamente.
3. Execute **Listar cartões** e **Consultar conta**. Copie o `id` do cartão desejado para `cardId` e o `id` da conta para `contaId`. Se a coleção original já trouxer esses IDs, confira-os antes de prosseguir. `transacaoId` está disponível para inspeção e as oito operações atuais dispensam seu preenchimento.
4. Execute **Home**, **Consultar cartão**, **Faturas anteriores**, **Consultar saldo** e **Consultar transações**. Mantenha credenciais e tokens nos valores locais do Postman.

## Build e medição

`npm run android:bundle -- B` compila o JavaScript com o endereço sintético quando a coleção local está ausente. Esse bundle permite inspecionar a composição dos módulos. Para compilar com outra base, defina `EXPO_PUBLIC_API_BASE_URL`. Reserve `EXPO_PUBLIC_*` para endereços que o aplicativo pode receber.

O medidor `node scripts/api-measure.cjs` usa a base HTTPS da coleção local ou a variável `SANDBOX_API_ORIGIN`. Essa variável permite iniciar o medidor sem a coleção no disco. Para medir dados reais, use o sandbox autorizado e uma sessão autenticada no app.
