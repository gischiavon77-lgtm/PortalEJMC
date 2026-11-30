/**
 * ESLint 9 (flat config) — substitui o `.eslintrc.json`.
 *
 * O Next.js 16 removeu o `next lint`; o lint roda pelo próprio ESLint
 * (`npm run lint` → `eslint .`). Mesmas regras de antes:
 *   - `eslint-config-next/core-web-vitals` e `eslint-config-next/typescript`;
 *   - `eslint-config-prettier/flat` por último (desliga regras de formatação);
 *   - variável, argumento ou erro não usado é erro, exceto com prefixo `_`.
 *
 * Regras novas do `eslint-plugin-react-hooks` 7 (vindas com o
 * `eslint-config-next` 16, pensadas para o React Compiler) ficam como AVISO:
 *   - `react-hooks/set-state-in-effect` — formulários que reiniciam o estado
 *     ao abrir (`useEffect` + `setState`); padrão que funciona hoje, mas a
 *     refatoração (estado derivado/`key`) é pendência registrada no CLAUDE.md;
 *   - `react-hooks/refs` — leitura de ref durante o render (NotificationBell).
 * Em `tests/e2e/`, `rules-of-hooks` fica desligada: o `use` das fixtures do
 * Playwright não é o hook `use` do React.
 *
 * Fica em ESLint 9: os plugins que o `eslint-config-next` 16 usa
 * (react, import, jsx-a11y) ainda não aceitam o ESLint 10.
 */

import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    files: ['tests/e2e/**/*.ts'],
    rules: { 'react-hooks/rules-of-hooks': 'off' },
  },
  globalIgnores([
    '.next/**',
    'node_modules/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'next-env.d.ts',
  ]),
]);
