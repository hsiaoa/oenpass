const security = require('eslint-plugin-security');

module.exports = [
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        window: 'readonly',
        document: 'readonly',
        fetch: 'readonly',
        alert: 'readonly',
        prompt: 'readonly',
        MockDataGenerator: 'readonly',
        event: 'readonly'
      }
    },
    plugins: {
      security
    },
    rules: {
      ...security.configs.recommended.rules,
      'no-unused-vars': 'warn'
    }
  }
];
