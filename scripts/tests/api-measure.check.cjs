const assert = require('node:assert/strict');
const test = require('node:test');
const { createMeasurementServer } = require('../api-measure.cjs');

test('mede respostas da API sem registrar identificação nem material de autenticação', async t => {
  const records = [];
  const fetchUpstream = async (url, { headers }) => {
    assert.equal(String(url), 'https://sandbox.example/api/cartoes/fixture-id');
    assert.equal(headers.AuthHeader, 'Bearer fixture-token');
    return new Response('{"valor":7}', { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const server = createMeasurementServer({ origin: 'https://sandbox.example/api', fetchUpstream, record: metric => records.push(metric) });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const root = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(root + '/cartoes/fixture-id', { headers: { AuthHeader: 'Bearer fixture-token' } });
  assert.deepEqual(await response.json(), { valor: 7 });
  assert.deepEqual(records, [{ category: 'cartao', status: 200, bytes: 11 }]);
  assert.equal((await fetch(root + '/unrelated')).status, 404);
  assert.equal((await fetch(root + '/cartoes', { method: 'POST' })).status, 405);
  assert.equal(records.length, 1);
});
