module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  plugins: ['@typescript-eslint', 'react', 'react-hooks'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'prettier',
  ],
  settings: { react: { version: 'detect' } },
  env: { browser: true, node: true, es2022: true },
  rules: {
    // allow ts-ignore for now
    '@typescript-eslint/ban-ts-comment': 'off',
    // allow any in small doses
    '@typescript-eslint/no-explicit-any': 'warn',
    // prefer explicit function return types in exported APIs
    '@typescript-eslint/explicit-module-boundary-types': 'off',
  },
};
