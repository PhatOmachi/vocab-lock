/* Kiểm tra ranh giới giữa các lớp trong src/ (bảng ở docs/phat-trien.md): lõi không biết trình duyệt, giao diện không biết Chrome */
import globals from 'globals';

const pick = (names) => Object.fromEntries(names.split(' ').map((n) => [n, 'readonly']));
// Thứ có sẵn ở mọi nơi chạy JavaScript: trình duyệt, Node, Deno, React Native (kèm polyfill)
const anywhere = pick('console URL AbortController AbortSignal TextDecoder TextEncoder crypto atob btoa setTimeout clearTimeout setInterval clearInterval FormData Blob');

/** Cấm import từ các lớp này */
const noImport = (...layers) => ['error', { patterns: layers.map((l) => ({ group: [`**/${l}/**`], message: `Lớp này không được dùng ${l}/` })) }];

const rules = {
  'no-undef': 'error',
  'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
  'no-redeclare': 'error',
  'no-dupe-keys': 'error',
  'no-unreachable': 'error',
  'no-const-assign': 'error',
  'prefer-const': ['error', { destructuring: 'all' }]
};

const layer = (files, vars, ...banned) => ({
  files,
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.es2024, ...vars } },
  rules: { ...rules, ...(banned.length ? { 'no-restricted-imports': noImport(...banned) } : {}) }
});

export default [
  { ignores: ['dist/', 'node_modules/', '.planning/'] },
  layer(['src/core/**'], anywhere, 'platform', 'ui', 'features', 'entries'),
  layer(['src/platform/memory/**'], { ...anywhere, structuredClone: 'readonly' }, 'ui', 'features', 'entries', 'chrome', 'web'),
  layer(['src/platform/web/**'], globals.browser, 'ui', 'features', 'entries', 'chrome'),
  layer(['src/platform/chrome/**'], { ...globals.browser, chrome: 'readonly' }, 'ui', 'features', 'entries'),
  layer(['src/ui/**'], globals.browser, 'platform', 'features', 'entries'),
  layer(['src/features/**'], globals.browser, 'platform', 'entries'),
  layer(['src/entries/**'], { ...globals.browser, chrome: 'readonly' }),
  layer(['scripts/**', 'eslint.config.js'], globals.node),
  {
    files: ['tests/**'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'commonjs', globals: { ...globals.es2024, ...globals.node } },
    rules: { 'no-undef': 'error', 'no-unused-vars': rules['no-unused-vars'] }
  },
  { files: ['tests/**/*.mjs'], languageOptions: { sourceType: 'module' } },
  { files: ['tests/helpers/web-app.mjs'], languageOptions: { globals: globals.browser } }
];
