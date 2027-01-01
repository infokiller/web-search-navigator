/* global module, require */

const js = require('@eslint/js');
const google = require('eslint-config-google');
const json = require('eslint-plugin-json');
const globals = require('globals');

module.exports = [
  js.configs.recommended,
  json.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
    },
    rules: {
      ...google.rules,
      // Both JSDoc rules were removed in ESLint 9.
      'require-jsdoc': 'off',
      'valid-jsdoc': 'off',
      'space-in-parens': ['error', 'never'],
    },
  },
  {
    files: ['src/**/*.js'],
    languageOptions: {
      globals: {...globals.browser, ...globals.webextensions},
    },
  },
];
