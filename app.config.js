module.exports = ({ config }) => ({
  ...config,
  ...(process.env.BUILD_VARIANT && {
    updates: { enabled: false },
    plugins: [
      ...config.plugins,
      ['@callstack/repack-expo', { configPath: 'rspack.config.mjs' }],
      './federation/with-loopback.js',
    ],
  }),
});
