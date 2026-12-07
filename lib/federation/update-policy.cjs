function decideDownload({ hasLocal, expensive, consent = false }) {
  if (expensive === false) return 'download';
  if (hasLocal) return 'defer';
  return consent ? 'download' : 'ask';
}

function compatible(release) {
  if (!release || release.contract !== 1 || !Number.isSafeInteger(release.version) || release.version < 1) return false;
  if (!Array.isArray(release.files) || !release.files.length) return false;
  const names = new Set();
  for (const file of release.files) {
    if (!file || !/^[\w-]+(?:\.[\w-]+)*\.bundle$/.test(file.name) || names.has(file.name)) return false;
    if (!Number.isSafeInteger(file.bytes) || file.bytes < 1 || !/^[a-f0-9]{32}$/.test(file.md5)) return false;
    names.add(file.name);
  }
  return names.has('Cartao.container.js.bundle');
}

function orderReleases(entries) {
  return entries.filter(name => /^v[1-9]\d*$/.test(name)).map(name => Number(name.slice(1))).sort((a, b) => b - a);
}

async function installRelease(storage, release) {
  try {
    await storage.stage(release);
    await storage.promote(release);
  } catch (error) {
    await storage.discardStage(release);
    throw error;
  }
}

module.exports = { decideDownload, compatible, installRelease, orderReleases };
