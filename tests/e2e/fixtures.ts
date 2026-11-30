import { test as base, expect, type Browser, type Page, type TestInfo } from '@playwright/test';

import { e2eEmail, e2eName, e2ePassword, type E2ERole } from './support/e2e-users';

/**
 * Fixtures dos E2E: páginas já logadas por papel.
 *
 * Os usuários são do projeto em execução (mobile/tablet/desktop) — ver
 * `support/e2e-users.ts`. A senha vem de `E2E_PASSWORD`, gerada pelo
 * `global-setup.ts` a cada execução.
 *
 * Seletores por papel e rótulo acessível (`getByRole`/`getByLabel`), como
 * o usuário enxerga a tela; `data-testid` só onde não há rótulo estável.
 */

export type { E2ERole };

export function userFor(role: E2ERole, testInfo: TestInfo) {
  const project = testInfo.project.name;
  return { email: e2eEmail(role, project), name: e2eName(role, project) };
}

/**
 * Preenche e envia o formulário de login (não espera o redirecionamento).
 * Espera a rede assentar antes de clicar: sem o JavaScript carregado, o
 * botão enviaria o formulário como HTML comum e o login não aconteceria.
 */
export async function submitLogin(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function loggedInPage(browser: Browser, testInfo: TestInfo, role: E2ERole) {
  // Contexto com as opções do projeto (viewport etc.) e a baseURL.
  const { viewport, baseURL, userAgent, deviceScaleFactor, isMobile, hasTouch } =
    testInfo.project.use;
  const context = await browser.newContext({
    viewport,
    baseURL,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
  });
  const page = await context.newPage();
  await submitLogin(page, userFor(role, testInfo).email, e2ePassword());
  await page.waitForURL('**/dashboard', { timeout: 60_000 });
  return { context, page };
}

type Fixtures = {
  adminPage: Page;
  diretorPage: Page;
  coordenadorPage: Page;
  membroPage: Page;
};

function roleFixture(role: E2ERole) {
  return async (
    { browser }: { browser: Browser },
    use: (page: Page) => Promise<void>,
    testInfo: TestInfo,
  ) => {
    const { context, page } = await loggedInPage(browser, testInfo, role);
    await use(page);
    await context.close();
  };
}

export const test = base.extend<Fixtures>({
  adminPage: roleFixture('admin'),
  diretorPage: roleFixture('diretor'),
  coordenadorPage: roleFixture('coordenador'),
  membroPage: roleFixture('membro'),
});

/** Mensagem de erro/aviso do formulário de login (o Next.js tem outro `role=alert` na página). */
export function loginAlert(page: Page) {
  return page.locator('form [role="alert"]');
}

/** Sidebar do portal (fixa a partir de 768px; menu recolhível no celular). */
export function sidebarOf(page: Page) {
  return page.locator('#portal-sidebar');
}

export { expect };
