module.exports = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'chrome/**',
      'pdfs/**',
      'public/assets/**',
      'dist/**',
      'out/**',
    ],
  },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      parser: require('@typescript-eslint/parser'),
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      '@typescript-eslint': require('@typescript-eslint/eslint-plugin'),
      react: require('eslint-plugin-react'),
      'react-hooks': require('eslint-plugin-react-hooks'),
    },
    settings: { react: { version: 'detect' } },
    rules: {
      // keep rules conservative to avoid disruptive bulk edits across legacy/admin code
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      'react/react-in-jsx-scope': 'off',
    },
  },
];
