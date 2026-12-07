/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const modulePath = path.join(__dirname, '..', 'sandbox-login.cjs');
const bridge = fs.existsSync(modulePath) ? require(modulePath) : {};
const example = path.join(__dirname, '../../materiais/colecao-postman-digital-banking.example.json');

test('carrega credenciais por variável e mantém o login com credenciais literais', t => {
  const os = require('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'digital-banking-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const file = path.join(dir, 'collection.json');
  const collection = JSON.parse(fs.readFileSync(example, 'utf8'));
  for (const entry of collection.variable) {
    if (entry.key === 'baseUrl') entry.value = 'https://sandbox.example.test';
    if (entry.key === 'clientId') entry.value = 'fixture-client';
    if (entry.key === 'clientSecret') entry.value = 'fixture-secret';
  }
  fs.writeFileSync(file, JSON.stringify(collection));
  assert.deepEqual(bridge.readSandbox(file), {
    baseUrl: 'https://sandbox.example.test', clientId: 'fixture-client', clientSecret: 'fixture-secret',
  });
  const payload = collection.item[0].request.body;
  payload.raw = JSON.stringify({ clientId: 'inline-client', clientSecret: 'inline-secret' });
  fs.writeFileSync(file, JSON.stringify(collection));
  assert.equal(bridge.readSandbox(file).clientSecret, 'inline-secret');
});

test('permite compilar com o modelo, mas pede configuração para login real', () => {
  assert.equal(bridge.readApiBaseUrl({file:example, allowExample:true}), 'https://example.invalid');
  assert.throws(() => bridge.readSandbox(example), /materiais\/README\.md/);
  assert.throws(() => bridge.readSandbox(path.join(__dirname, 'ausente.json')), /materiais\/README\.md/);
});

test('encaminha o login da coleção e devolve somente o token ao celular', async (t) => {
  assert.equal(typeof bridge.createLoginServer, 'function');
  let request;
  const server = bridge.createLoginServer({
    baseUrl: 'https://sandbox.example.test',
    clientId: 'test-client', clientSecret: 'test-only-secret',
    fetchImpl: async (url, options) => {
      request = {url, body: JSON.parse(options.body)};
      return Response.json({token:'test-token', unexpected:'private'});
    },
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const loginUrl = 'http://127.0.0.1:' + server.address().port + '/login';
  const res = await fetch(loginUrl, {method:'POST', body:JSON.stringify({cpf:'00000000000', password:'synthetic'})});
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {token:'test-token'});
  assert.deepEqual(request, {url:'https://sandbox.example.test/login',body:{
    clientId:'test-client',clientSecret:'test-only-secret',user:{cpf:'00000000000',password:'synthetic'},
  }});
  assert.equal((await fetch(loginUrl, {method:'POST',body:'invalid'})).status,400);
});
