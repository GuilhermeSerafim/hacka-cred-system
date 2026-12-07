/* global __dirname */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { compatible } = require('../lib/federation/update-policy.cjs');

const root = path.resolve(__dirname, '..');
const version = Number(process.argv[2] || 2);
if (![1, 2].includes(version)) throw Error('Uso: npm run card:bundle -- 1|2');
const temp = path.join(root, 'dist', 'remote-output', 'CartaoV' + version);
const target = path.join(root, 'dist', 'card', 'v' + version);
fs.mkdirSync(temp, { recursive: true });
const stats = path.join(temp, 'stats-' + process.pid + '-' + Date.now() + '.json');
const build = spawnSync(process.execPath, [
  require.resolve('@react-native-community/cli/build/bin.js'), 'webpack-bundle',
  '--config', 'federation/rspack.remote.mjs', '--platform', 'android', '--dev', 'false',
  '--entry-file', 'federation/standalone.js', '--max-workers', '2',
  '--bundle-output', path.join(temp, 'unused-main.js'), '--stats', 'errors-warnings', '--json', stats,
], { cwd: root, env: { ...process.env, NODE_ENV: 'production', CARD_VERSION: String(version) }, stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status || 1);
if (!fs.existsSync(stats)) throw Error('A compilação não gerou estatísticas para esta execução.');
const report = JSON.parse(fs.readFileSync(stats, 'utf8'));
fs.unlinkSync(stats);
if (report.errors?.length || report.errorsCount) throw Error('O compilador encontrou erros no módulo.');
// Only ship the container and its dependency chunks. Source maps and the
// standalone application entry never reach the device.
const compiled = path.join(root, 'dist', 'compilation', 'CartaoV' + version);
const files = fs.readdirSync(compiled).filter(name => name.endsWith('.bundle') && name !== 'index.bundle');
fs.mkdirSync(target, { recursive: true });
const release = { contract: 1, version, files: files.map(name => {
  const bytes = fs.readFileSync(path.join(compiled, name));
  fs.writeFileSync(path.join(target, name), bytes);
  return { name, bytes: bytes.length, md5: crypto.createHash('md5').update(bytes).digest('hex') };
}) };
if (!compatible(release)) throw Error('Container incompleto em ' + compiled);
fs.writeFileSync(path.join(target, 'release.json'), JSON.stringify(release, null, 2));
console.log('Cartão v' + version, release.files.map(file => file.name + ' ' + file.bytes + ' bytes').join(', '));
