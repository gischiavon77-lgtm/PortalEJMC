import { test, expect, userFor } from './fixtures';

/**
 * E2E: comunicados (Task 21.7).
 * Coordenador publica; o comunicado aparece no mural com título,
 * conteúdo, autor e data; membro lê mas não vê o botão de publicar.
 */

test.describe('Comunicados', () => {
  test('coordenador publica e o membro lê no mural', async ({
    coordenadorPage,
    membroPage,
  }, testInfo) => {
    const title = `Comunicado E2E ${testInfo.project.name} ${Date.now()}`;
    const content = 'Comunicado criado pelo teste E2E do Portal EJMC.';

    await coordenadorPage.goto('/comunicados');
    await coordenadorPage.getByRole('button', { name: /novo comunicado/i }).click();

    const dialog = coordenadorPage.getByRole('dialog', { name: 'Novo comunicado' });
    await dialog.getByLabel('Título').fill(title);
    await dialog.getByLabel(/conteúdo/i).fill(content);
    await dialog.getByRole('button', { name: 'Publicar comunicado' }).click();

    await expect(coordenadorPage.getByText('Comunicado publicado com sucesso!')).toBeVisible();

    // No mural do membro: título, conteúdo, autor e data
    await membroPage.goto('/comunicados');
    const card = membroPage
      .getByRole('feed', { name: 'Mural de comunicados' })
      .getByRole('article', { name: title });
    await expect(card).toBeVisible();
    await expect(card).toContainText(content);
    await expect(card).toContainText(userFor('coordenador', testInfo).name);
    await expect(card.locator('time')).toBeVisible();
  });

  test('membro não vê o botão "Novo comunicado"', async ({ membroPage }) => {
    await membroPage.goto('/comunicados');
    await expect(membroPage.getByRole('heading', { level: 1, name: 'Comunicados' })).toBeVisible();
    await expect(membroPage.getByRole('button', { name: /novo comunicado/i })).toHaveCount(0);
  });
});
