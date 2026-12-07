/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const variant = process.argv[2];
if (!['A', 'B', 'C'].includes(variant)) throw Error('Uso: npm run android:bundle -- A|B|C');
const target = path.join(root, 'dist', 'host', variant);
const compiled = path.join(root, 'dist', 'compilation', variant);
const loginUrl = process.env.EXPO_PUBLIC_LOGIN_URL || 'http://127.0.0.1:4317/login';
const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || require('./sandbox-login.cjs').readApiBaseUrl({allowExample:true});
function inspect() {
  const bundle = fs.readFileSync(path.join(compiled, 'index.bundle'));
  if (!bundle.includes(loginUrl) || !bundle.includes(apiBaseUrl)) {
    throw Error('O bundle não contém os endereços públicos esperados de login e consultas.');
  }
  const map = JSON.parse(fs.readFileSync(path.join(compiled, 'index.bundle.map'), 'utf8'));
  const includes = suffix => map.sources.some(file => file.replaceAll('\\', '/').endsWith(suffix));
  const account = includes('/packages/conta/src/AccountScreen.tsx');
  const card = includes('/packages/cartao/CardScreen.tsx');
  const federation = includes('/lib/federation/FederatedEntry.tsx');
  if (!account || card !== (variant !== 'C') || federation !== (variant !== 'A')) {
    throw Error('A composição compilada não corresponde à variante ' + variant);
  }
  const fonts = fs.readdirSync(path.join(compiled, 'font')).filter(name => name.endsWith('.ttf'));
  if (federation && !fonts.some(name => name.endsWith('_feather.ttf'))) {
    throw Error('A biblioteca compartilhada de ícones de Cartão está ausente no host.');
  }
  const fontBytes = fonts.reduce((sum, name) => sum + fs.statSync(path.join(compiled, 'font', name)).size, 0);
  console.log(JSON.stringify({ variant, account, card, federation, jsBytes: bundle.length,
    sourceFiles: map.sources.length, fontFiles: fonts.length, fontBytes,
    sha256: createHash('sha256').update(bundle).digest('hex') }, null, 2));
}
if (process.argv[3] === '--inspect') { inspect(); process.exit(0); }
fs.mkdirSync(target, { recursive: true });
const stats = path.join(target, 'stats-' + Date.now() + '.json');
const env = { ...process.env, BUILD_VARIANT: variant, NODE_ENV: 'production' };
env.EXPO_PUBLIC_LOGIN_URL = loginUrl;
env.EXPO_PUBLIC_API_BASE_URL = apiBaseUrl;
const result = spawnSync(process.execPath, [
  require.resolve('@react-native-community/cli/build/bin.js'), 'webpack-bundle',
  '--config', 'rspack.config.mjs', '--entry-file', 'node_modules/expo-router/entry.js',
  '--platform', 'android', '--dev', 'false', '--max-workers', '2',
  '--bundle-output', path.join(target, 'index.android.bundle'),
  '--assets-dest', path.join(target, 'res'), '--stats', 'errors-warnings', '--json', stats,
], { cwd: root, env, stdio: 'inherit' });
if (result.status !== 0 || !fs.existsSync(stats)) process.exit(result.status || 1);
const report = JSON.parse(fs.readFileSync(stats, 'utf8'));
if (report.errors?.length || report.errorsCount) throw Error('A compilação do host falhou.');
// Check what actually made it into the executable bundle. In particular, an
// import used only for TypeScript types must leave zero CardScreen code in C.
inspect();
console.log('Host Android ' + variant + ' compilado em ' + target);
