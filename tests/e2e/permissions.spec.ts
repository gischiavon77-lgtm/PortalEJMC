import { test, expect, sidebarOf } from './fixtures';

/**
 * E2E: controle de permissão (Task 21.8).
 * Membro não entra no /admin (vai para /403) nem usa a API de admin;
 * admin entra normalmente.
 */

test.describe('Controle de permissão', () => {
  test('membro é levado para /403 ao abrir /admin', async ({ membroPage }) => {
    await membroPage.goto('/admin');
    await membroPage.waitForURL('**/403');
    await expect(membroPage.getByRole('heading', { name: 'Acesso restrito' })).toBeVisible();
  });

  test('membro não tem o item Admin no menu', async ({ membroPage }) => {
    await membroPage.goto('/dashboard');
    const sidebar = sidebarOf(membroPage);
    await expect(sidebar.getByRole('link', { name: 'Dashboard' })).toBeAttached();
    await expect(sidebar.getByRole('link', { name: 'Admin' })).toHaveCount(0);
  });

  test('membro recebe 403 na API de usuários', async ({ membroPage }) => {
    const res = await membroPage.request.get('/api/users');
    expect(res.status()).toBe(403);
  });

  test('admin abre /admin normalmente', async ({ adminPage }) => {
    await adminPage.goto('/admin');
    await expect(adminPage).toHaveURL(/\/admin/);
    await expect(
      adminPage.getByRole('heading', { level: 1, name: 'Gerenciar Contas' }),
    ).toBeVisible();
    await expect(sidebarOf(adminPage).getByRole('link', { name: 'Admin' })).toBeAttached();
  });
});
