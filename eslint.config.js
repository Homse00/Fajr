// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "desktop/*"],
  },
  {
    // Testerna laddar skärmar med require() efter att mockarna har registrerats.
    files: ['src/__tests__/**', 'jest.*.js'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
