const test = require('node:test');
const assert = require('node:assert/strict');
const { prepareFontCache } = require('../../lib/expo-go-font-cache.cjs');

test('cria o cache antes de carregar ícones e limpa apenas diretórios de fonte vazios', async () => {
  const root = 'file:///example/cache/';
  const placeholder = 'ExponentAsset-' + 'a'.repeat(32) + '.ttf';
  const validFont = 'ExponentAsset-' + 'b'.repeat(32) + '.ttf';
  const nonEmpty = 'ExponentAsset-' + 'c'.repeat(32) + '.ttf';
  const deleted = [];
  let created = false;
  await prepareFontCache({
    cacheDirectory: root,
    makeDirectoryAsync: async (uri, options) => { assert.equal(uri, root); assert.equal(options.intermediates, true); created = true; },
    readDirectoryAsync: async uri => {
      assert.ok(created);
      if (uri === root) return [placeholder, validFont, nonEmpty, 'outros-arquivos'];
      return uri === root + placeholder ? [] : ['metadata'];
    },
    getInfoAsync: async uri => ({ exists: true, isDirectory: uri !== root + validFont }),
    deleteAsync: async uri => { deleted.push(uri); },
  });
  assert.deepEqual(deleted, [root + placeholder]);
});
