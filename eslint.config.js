import js from '@eslint/js';
import globals from 'globals';

export default [
    { ignores: ['**/node_modules/', 'dist/'] },
    js.configs.recommended,
    {
        rules: {
            eqeqeq: 'error',
            'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
        },
    },
    { files: ['frontend/js/**'], languageOptions: { globals: globals.browser } },
    {
        files: ['backend/**', 'scripts/**', 'tests/**', '*.js'],
        languageOptions: { globals: globals.node },
    },
    { files: ['tests/browser/**'], languageOptions: { globals: globals.browser } },
];
