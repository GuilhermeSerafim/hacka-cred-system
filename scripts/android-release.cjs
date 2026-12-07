/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const variant = process.argv[2];
if (!['A', 'B', 'C'].includes(variant)) throw Error('Uso: npm run android:release -- A|B|C');
const env = { ...process.env, BUILD_VARIANT: variant, NODE_ENV: 'production' };
env.EXPO_PUBLIC_LOGIN_URL ||= 'http://127.0.0.1:4317/login';
env.EXPO_PUBLIC_API_BASE_URL ||= require('./sandbox-login.cjs').readApiBaseUrl();
function run(binary, args, cwd) {
  const result = spawnSync(binary, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
run(process.execPath, [require.resolve('expo/bin/cli'), 'prebuild', '--platform', 'android', '--no-install'], root);
const android = path.join(root, 'android');
// The Expo config plugin declares the variant and public URLs as task inputs.
// Native compilation remains incremental between the three comparisons.
const args = [':app:assembleRelease'];
if (env.HACKA_CRED_ANDROID_ABI) args.push('-PreactNativeArchitectures=' + env.HACKA_CRED_ANDROID_ABI);
if (process.platform === 'win32') run('cmd.exe', ['/d', '/c', 'gradlew.bat', ...args], android);
else run('./gradlew', args, android);
const output = path.join(root, 'dist', 'apk');
fs.mkdirSync(output, { recursive: true });
const target = path.join(output, 'credsystem-' + variant + '.apk');
fs.copyFileSync(path.join(android, 'app/build/outputs/apk/release/app-release.apk'), target);
console.log(target);
