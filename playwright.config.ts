import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

/** Porta própria dos E2E, para não reaproveitar um `npm run dev` aberto. */
const E2E_PORT = 3100;
const E2E_URL = `http://localhost:${E2E_PORT}`;

/**
 * Playwright — E2E do Portal EJMC.
 * 3 viewports: mobile (320px), tablet (768px), desktop (1440px).
 *
 * - Roda contra o BUILD DE PRODUÇÃO: `next build` + `next start` na porta
 *   3100, com o banco do `.env`. Com o `next dev` os testes ficavam
 *   instáveis (recompilação no meio da execução, ex.: quando o OneDrive
 *   regrava arquivos). O build também é o mais perto do que vai ao ar.
 *   Feche o `npm run dev` antes: os dois usam a pasta `.next`.
 * - O build baixa as fontes do Google (`next/font`) e às vezes falha por
 *   rede; por isso o comando tenta o build duas vezes.
 * - Nesse servidor, email (Resend) e Google Calendar ficam desligados,
 *   para os testes não enviarem emails nem criarem eventos reais.
 * - `global-setup.ts` cria os usuários de teste (um conjunto por viewport)
 *   com senha aleatória; `global-teardown.ts` apaga o que eles criaram e
 *   os desativa. Ver `tests/e2e/support/`.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  globalTeardown: './tests/e2e/global-teardown.ts',
  fullyParallel: true,
  forbidOnly: isCI,
  // Uma nova tentativa local, para oscilações do banco remoto. Teste que só
  // passa na segunda tentativa aparece como "flaky" no relatório.
  retries: isCI ? 2 : 1,
  // Poucos workers: o banco é remoto; paralelismo alto só gera timeouts.
  workers: isCI ? 1 : 3,
  reporter: isCI ? 'github' : [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: E2E_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 320, height: 720 },
      },
    },
    {
      name: 'tablet',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: `(npx next build || npx next build) && npx next start -p ${E2E_PORT}`,
    url: `${E2E_URL}/login`,
    reuseExistingServer: false,
    // Inclui o tempo do build (duas tentativas, se preciso).
    timeout: 600_000,
    env: {
      NEXTAUTH_URL: E2E_URL,
      AUTH_URL: E2E_URL,
      APP_BASE_URL: E2E_URL,
      AUTH_TRUST_HOST: 'true',
      RESEND_API_KEY: '',
      GOOGLE_CALENDAR_ID: '',
      GOOGLE_SERVICE_ACCOUNT_KEY: '',
      GOOGLE_SERVICE_ACCOUNT_KEY_FILE: '',
    },
  },
});
