/**
 * Preparação global dos E2E (roda uma vez, antes de tudo; o servidor do
 * `webServer` já está no ar).
 *
 * 1. Gera uma senha aleatória para esta execução (`E2E_PASSWORD`); o
 *    Playwright repassa a variável aos workers dos testes.
 * 2. Limpa sobras de execuções anteriores (ver `cleanupE2EData`).
 * 3. Cria/ativa os usuários de teste com essa senha.
 * 4. Aquece o servidor: entra como admin de teste e abre cada página uma
 *    vez (conexões com o banco e caches prontos antes dos testes).
 */

import { randomBytes } from 'node:crypto';

import { chromium, type FullConfig } from '@playwright/test';

import { stubStorageImages } from './fixtures';
import { cleanupE2EData, createE2EPrisma, prepareE2EUsers } from './support/db';
import { e2eEmail } from './support/e2e-users';

const WARM_UP_ROUTES = [
  '/dashboard',
  '/cronograma',
  '/comunicados',
  '/enquetes',
  '/reservas',
  '/estrutura',
  '/estrutura/vendas',
  '/admin',
  '/cadastro',
];

async function warmUp(baseURL: string, password: string): Promise<void> {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ baseURL });
    await stubStorageImages(context);
    const page = await context.newPage();
    page.setDefaultTimeout(120_000);
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.getByLabel('Email', { exact: true }).fill(e2eEmail('admin', 'desktop'));
    await page.getByLabel('Senha', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.waitForURL('**/dashboard');
    for (const route of WARM_UP_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
    }
  } finally {
    await browser.close();
  }
}

export default async function globalSetup(config: FullConfig): Promise<void> {
  // Maiúscula, minúscula e número garantidos (mesma regra do cadastro).
  const password = `E2e${randomBytes(12).toString('base64url')}9`;
  process.env.E2E_PASSWORD = password;

  const prisma = createE2EPrisma();
  try {
    await cleanupE2EData(prisma);
    await prepareE2EUsers(prisma, password);
  } finally {
    await prisma.$disconnect();
  }

  const baseURL = config.projects[0]?.use.baseURL;
  if (baseURL) await warmUp(baseURL, password);
}
