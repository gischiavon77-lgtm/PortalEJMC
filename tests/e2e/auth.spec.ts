import { test, expect, loginAlert, submitLogin, userFor } from './fixtures';
import { E2E_EMAIL_DOMAIN, E2E_SIGNUP_PREFIX } from './support/e2e-users';

/**
 * E2E: autenticação.
 * Task 21.2 (cadastro → aprovação → login → página inicial) e
 * Task 21.3 (login inválido com mensagem genérica + bloqueio após 5 falhas).
 */

const GENERIC_ERROR = /credenciais inválidas/i;

test.describe('Cadastro → aprovação → login', () => {
  test('nova conta fica pendente, admin aprova e a pessoa entra', async ({
    page,
    adminPage,
  }, testInfo) => {
    const email = `${E2E_SIGNUP_PREFIX}${testInfo.project.name}.${Date.now()}@${E2E_EMAIL_DOMAIN}`;
    const password = 'SenhaSegura1';

    // 1. Cadastro
    await page.goto('/cadastro');
    await page.getByLabel('Nome completo').fill('E2E Cadastro');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Senha', { exact: true }).fill(password);
    await page.getByLabel('Confirmar senha', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(page.getByRole('status')).toContainText(/aguardando aprovação/i);

    // 2. Antes da aprovação, o login é recusado com o aviso de pendência
    await submitLogin(page, email, password);
    await expect(loginAlert(page)).toContainText(/aguardando aprovação/i);

    // 3. Admin aprova na aba Pendentes
    await adminPage.goto('/admin?status=PENDING');
    const row = adminPage.getByRole('row', { name: new RegExp(email.replace(/\./g, '\\.')) });
    await row.getByRole('button', { name: 'Aprovar' }).click();
    await expect(adminPage.getByText(/conta aprovada com sucesso/i)).toBeVisible();

    // 4. A pessoa entra e cai na página inicial
    await submitLogin(page, email, password);
    await page.waitForURL('**/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: /^Olá/ })).toBeVisible();
  });
});

test.describe('Login com credenciais inválidas', () => {
  test('email inexistente mostra a mensagem genérica', async ({ page }) => {
    await submitLogin(page, `naoexiste.${Date.now()}@${E2E_EMAIL_DOMAIN}`, 'SenhaErrada1');

    const alert = loginAlert(page);
    await expect(alert).toHaveText(GENERIC_ERROR);
    await expect(alert).not.toHaveText(/não encontrado|senha incorreta/i);
  });

  test('senha errada de um email existente mostra a mesma mensagem', async ({ page }, testInfo) => {
    await submitLogin(page, userFor('membro', testInfo).email, 'SenhaCompletamenteErrada1');
    await expect(loginAlert(page)).toHaveText(GENERIC_ERROR);
  });

  test('/login?error=toString mostra a mensagem genérica', async ({ page }) => {
    // Nome herdado do protótipo não é código de erro previsto.
    await page.goto('/login?error=toString', { waitUntil: 'networkidle' });
    await expect(loginAlert(page)).toHaveText(GENERIC_ERROR);
  });

  test('a conta é bloqueada após 5 tentativas com falha', async ({ page }, testInfo) => {
    const { email } = userFor('bloqueio', testInfo);

    for (let i = 0; i < 5; i++) {
      await submitLogin(page, email, `SenhaErrada${i}`);
      await expect(loginAlert(page)).toBeVisible();
    }

    await submitLogin(page, email, 'SenhaErrada5');
    await expect(loginAlert(page)).toHaveText(/conta bloqueada/i);
  });
});
