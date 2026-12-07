const { test } = require('node:test');
const assert = require('node:assert/strict');
const { decideDownload, installRelease, compatible, orderReleases } = require('./update-policy.cjs');

test('MOD-08: uma versão funcional dispensa atualização opcional em conexão tarifada ou desconhecida', () => {
  for (const expensive of [true, null, undefined]) {
    assert.equal(decideDownload({ hasLocal: true, expensive, consent: true }), 'defer');
    assert.equal(decideDownload({ hasLocal: false, expensive }), 'ask');
  }
  assert.equal(decideDownload({ hasLocal: false, expensive: true, consent: true }), 'download');
  assert.equal(decideDownload({ hasLocal: true, expensive: false }), 'download');
});

test('MOD-06: falta de espaço descarta somente a área incompleta e preserva a versão em uso', async () => {
  const calls = [];
  const storage = {
    stage: async () => { calls.push('stage'); throw Error('ENOSPC'); },
    discardStage: async () => calls.push('discard'),
    promote: async () => calls.push('promote'),
  };
  await assert.rejects(installRelease(storage, {}), /ENOSPC/);
  assert.deepEqual(calls, ['stage', 'discard']);
});

test('a versão somente pode ser promovida depois da verificação da transferência completa', async () => {
  const calls = [];
  await installRelease({
    stage: async () => calls.push('verified'),
    promote: async () => calls.push('promote'),
    discardStage: async () => calls.push('discard'),
  }, {});
  assert.deepEqual(calls, ['verified', 'promote']);
});

test('o host aceita somente a ABI e os arquivos da distribuição prevista', () => {
  const release = { contract: 1, version: 2, files: [{ name: 'Cartao.container.js.bundle', bytes: 3, md5: 'a'.repeat(32) }] };
  assert.ok(compatible(release));
  assert.equal(compatible({ ...release, contract: 2 }), false);
  assert.equal(compatible({ ...release, version: 1.1 }), false);
  assert.equal(compatible({ ...release, files: [{ ...release.files[0], name: '../host.js' }] }), false);
  assert.deepEqual(orderReleases(['v2', 'v10', 'partial-v11', 'v1.tmp']), [10, 2]);
});
