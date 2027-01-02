import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'api/**/*', 'v1/**/*', 'v2/**/*', 'v3/**/*', 'v4/**/*', 'v5/**/*', 'v6/**/*', 'backroom/**/*', 'quiz/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
