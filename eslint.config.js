// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    // Reglas del React Compiler que eslint-config-expo 58 trae como error.
    // El código es anterior a ellas y no usa el compilador: quedan como aviso
    // hasta migrar cada caso.
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      'react-hooks/immutability': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/use-memo': 'warn',
    },
  },
  {
    ignores: ["dist/*"],
  }
]);
