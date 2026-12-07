// Expo Asset 58 on Android can create an empty directory at the font's path
// when its project cache has not been created yet.
async function prepareFontCache(storage) {
  const root = storage.cacheDirectory;
  if (!root) return;
  await storage.makeDirectoryAsync(root, { intermediates: true });
  for (const name of await storage.readDirectoryAsync(root)) {
    if (!/^ExponentAsset-[0-9a-f]{32}\.ttf$/.test(name)) continue;
    const path = root + name;
    const info = await storage.getInfoAsync(path);
    if (info.exists && info.isDirectory && (await storage.readDirectoryAsync(path)).length === 0) {
      await storage.deleteAsync(path, { idempotent: true });
    }
  }
}

module.exports = { prepareFontCache };
