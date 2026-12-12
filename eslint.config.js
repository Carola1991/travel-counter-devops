"use strict";
const js = require("@eslint/js");
const globals = require("globals");

const commonRules = {
  eqeqeq: "error",
  "no-var": "error",
  "prefer-const": "error",
  "no-unused-vars": ["error", { argsIgnorePattern: "^_" }]
};

module.exports = [
  { ignores: ["node_modules/**", "_site/**"] },
  js.configs.recommended,
  {
    files: ["assets/js/**/*.js", "config.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: { ...globals.browser, Counter: "readonly", Storage2: "readonly", UI: "readonly", Sentry: "readonly" }
    },
    rules: commonRules
  },
  {
    files: ["backend/**/*.js", "eslint.config.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "commonjs", globals: globals.node },
    rules: commonRules
  }
];