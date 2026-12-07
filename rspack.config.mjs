import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rspack } from '@rspack/core';
import * as Repack from '@callstack/repack';
import { ExpoPlugin } from '@callstack/repack-expo/rspack';

const root = path.dirname(fileURLToPath(import.meta.url));

export default env => {
  const variant = process.env.BUILD_VARIANT || 'B';
  if (!['A', 'B', 'C'].includes(variant)) throw Error('Use BUILD_VARIANT=A, B ou C');
  const plugins = [new ExpoPlugin({ platform: 'android' })];
  if (variant !== 'A') {
    plugins.push(
      new rspack.NormalModuleReplacementPlugin(/[/\\]federation[/\\]CardEntry(?:\.tsx)?$/, path.join(root, 'lib/federation/FederatedEntry.tsx')),
      new Repack.plugins.ModuleFederationPluginV1({
        name: 'CredsystemHost',
        shared: {
          react: { singleton: true, eager: true },
          'react-native': { singleton: true, eager: true },
          '@expo/vector-icons/Feather': { singleton: true, eager: true, packageName: '@expo/vector-icons' },
        },
      }),
    );
  }
  if (variant === 'C') {
    plugins.push(new rspack.NormalModuleReplacementPlugin(/^\.\/embedded$/, path.join(root, 'lib/federation/on-demand.ts')));
  }
  return {
    context: root, mode: env.mode, devServer: env.devServer, name: 'android',
    output: { uniqueName: 'CredsystemHost', path: path.join(root, 'dist', 'compilation', variant) },
    plugins,
  };
};
