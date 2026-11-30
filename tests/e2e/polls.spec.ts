import { test, expect } from './fixtures';

/**
 * E2E: enquetes (Task 21.5).
 * Diretor cria a enquete; membro vota com um clique e pode trocar o
 * voto, mas continua com um voto só (não vota duas vezes).
 */

test.describe('Enquetes', () => {
  test('diretor cria, membro vota e troca o voto sem duplicar', async ({
    diretorPage,
    membroPage,
  }, testInfo) => {
    const title = `Enquete E2E ${testInfo.project.name} ${Date.now()}`;
    const options = ['Opção A', 'Opção B', 'Opção C'];

    // 1. Diretor cria a enquete com três opções
    await diretorPage.goto('/enquetes');
    await diretorPage.getByRole('button', { name: /nova enquete/i }).click();

    const dialog = diretorPage.getByRole('dialog', { name: 'Nova enquete' });
    await dialog.getByLabel('Título').fill(title);
    await dialog.getByLabel('Descrição').fill('Enquete criada pelo teste E2E.');
    await dialog.getByRole('button', { name: /adicionar opção/i }).click();
    for (let i = 0; i < options.length; i++) {
      await dialog.getByLabel(`Opção ${i + 1}`, { exact: true }).fill(options[i]);
    }
    await dialog.getByRole('button', { name: 'Criar enquete' }).click();
    await expect(diretorPage.getByText('Enquete criada com sucesso!')).toBeVisible();

    // 2. Membro vota na opção A
    await membroPage.goto('/enquetes');
    const poll = membroPage.getByRole('article', { name: title });
    await poll.getByRole('button', { name: 'Votar em: Opção A' }).click();
    await expect(membroPage.getByText('Voto registrado com sucesso!')).toBeVisible();
    await expect(poll.getByLabel('Seu voto atual: Opção A')).toBeVisible();
    await expect(poll).toContainText('1 voto');

    // 3. Troca para a opção B: o voto muda, o total continua 1
    await poll.getByRole('button', { name: 'Votar em: Opção B' }).click();
    await expect(poll.getByLabel('Seu voto atual: Opção B')).toBeVisible();
    await expect(poll.getByRole('button', { name: 'Votar em: Opção A' })).toBeVisible();
    await expect(poll).toContainText('1 voto');
    await expect(poll).not.toContainText('2 votos');
  });
});
