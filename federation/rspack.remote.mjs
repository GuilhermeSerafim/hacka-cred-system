import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as Repack from '@callstack/repack';
import { ExpoPlugin } from '@callstack/repack-expo/rspack';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export default env => {
  const version = Number(process.env.CARD_VERSION);
  if (![1, 2].includes(version)) throw Error('CARD_VERSION deve ser 1 ou 2');
  const name = 'CartaoV' + version;
  const outputPath = path.join(root, 'dist', 'remote-output', name);
  return {
    context: root, mode: env.mode, name: 'android',
    output: { uniqueName: name, path: path.join(root, 'dist', 'compilation', name) },
    plugins: [
      new ExpoPlugin({ platform: 'android', entry: 'federation/standalone.js', repack: {
        extraChunks: [{ include: /.*/, type: 'remote', outputPath }],
        output: { auxiliaryAssetsPath: outputPath },
      } }),
      new Repack.plugins.ModuleFederationPluginV1({
        name, filename: 'Cartao.container.js.bundle',
        exposes: { './CardScreen': './federation/remote-v' + version + '.tsx' },
        shared: {
          react: { singleton: true, import: false, requiredVersion: '19.3.0' },
          'react-native': { singleton: true, import: false, requiredVersion: '0.88.1' },
          '@expo/vector-icons/Feather': { singleton: true, import: false, requiredVersion: '^15.0.2', packageName: '@expo/vector-icons' },
        },
      }),
    ],
  };
};
