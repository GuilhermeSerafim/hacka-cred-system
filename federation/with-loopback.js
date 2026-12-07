const fs = require('node:fs/promises');
const path = require('node:path');
const { withAndroidManifest, withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

module.exports = function withLoopback(config) {
  config = withAppBuildGradle(config, mod => {
    if (!mod.modResults.contents.includes('credsystemBuildVariant')) {
      mod.modResults.contents += `
tasks.configureEach { task ->
    if (task.name.startsWith("createBundle") && task.name.endsWith("JsAndAssets")) {
        task.inputs.property("credsystemBuildVariant", providers.environmentVariable("BUILD_VARIANT").orElse("B"))
        ["EXPO_PUBLIC_API_BASE_URL", "EXPO_PUBLIC_LOGIN_URL", "EXPO_PUBLIC_CARD_ORIGIN"].each { key ->
            task.inputs.property(key, providers.environmentVariable(key).orElse(""))
        }
    }
}
`;
    }
    return mod;
  });
  config = withAndroidManifest(config, mod => {
    mod.modResults.manifest.application[0].$['android:networkSecurityConfig'] = '@xml/hackacred_network_security';
    return mod;
  });
  return withDangerousMod(config, ['android', async mod => {
    const resources = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    await fs.mkdir(resources, { recursive: true });
    await fs.writeFile(path.join(resources, 'hackacred_network_security.xml'), [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<network-security-config>',
      '  <base-config cleartextTrafficPermitted="false" />',
      '  <domain-config cleartextTrafficPermitted="true"><domain>127.0.0.1</domain></domain-config>',
      '</network-security-config>',
    ].join('\n'));
    return mod;
  }]);
};
