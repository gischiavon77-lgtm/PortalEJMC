import { test, expect, sidebarOf } from './fixtures';

/**
 * E2E: navegação responsiva (Task 21.4).
 * A partir de 768px a sidebar fica fixa e não há barra superior; abaixo
 * disso a sidebar vira um menu que abre pelo botão da barra superior.
 */

test.describe('Navegação responsiva', () => {
  test('tablet e desktop: sidebar sempre visível, sem botão de menu', async ({
    membroPage,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Comportamento de telas a partir de 768px.');

    await membroPage.goto('/dashboard');
    const sidebar = sidebarOf(membroPage);
    await expect(sidebar).toBeInViewport();
    await expect(membroPage.getByRole('button', { name: 'Abrir menu de navegação' })).toBeHidden();
    await expect(sidebar.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Estrutura' })).toBeVisible();
  });

  test('celular: menu fechado, abre pelo botão e fecha com Esc', async ({
    membroPage,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Comportamento de telas abaixo de 768px.');

    await membroPage.goto('/dashboard');
    const sidebar = sidebarOf(membroPage);
    const menuButton = membroPage.getByRole('button', { name: 'Abrir menu de navegação' });

    await expect(sidebar).not.toBeInViewport();
    await expect(menuButton).toBeVisible();

    await menuButton.click();
    await expect(sidebar).toBeInViewport();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');

    await membroPage.keyboard.press('Escape');
    await expect(sidebar).not.toBeInViewport();
  });

  test('celular: escolher um item do menu navega e fecha o menu', async ({
    membroPage,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Comportamento de telas abaixo de 768px.');

    await membroPage.goto('/dashboard');
    await membroPage.getByRole('button', { name: 'Abrir menu de navegação' }).click();
    const sidebar = sidebarOf(membroPage);
    await sidebar.getByRole('link', { name: 'Estrutura' }).click();

    await membroPage.waitForURL('**/estrutura');
    await expect(sidebar).not.toBeInViewport();
  });
});
