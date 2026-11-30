import { test, expect } from './fixtures';
import { E2E_PROJECTS } from './support/e2e-users';

/**
 * E2E (Fase 4 da reforma): um evento futuro criado no calendário aparece
 * em "Próximos Eventos" na página inicial, com a categoria escolhida.
 *
 * Roda contra o app e o banco do `.env` (`npm run test:e2e`); os usuários
 * de teste são criados pelo `global-setup.ts`.
 *
 * O evento fica nos próximos dias às 09:00, para estar entre os próximos
 * (a lista mostra os 5 primeiros). Cada viewport usa um dia diferente
 * (amanhã, depois de amanhã, …): o calendário mostra no máximo 3 eventos
 * por dia e esconde o resto em "+N mais".
 */

const pad = (n: number) => String(n).padStart(2, '0');

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function localDateTime(d: Date, hour: number): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:00`;
}

test.describe('Cronograma — evento futuro em "Próximos Eventos"', () => {
  test('coordenador cria evento e ele aparece na página inicial', async ({
    coordenadorPage,
  }, testInfo) => {
    const index = E2E_PROJECTS.indexOf(testInfo.project.name as (typeof E2E_PROJECTS)[number]);
    const day = daysFromNow(1 + Math.max(index, 0));
    const title = `Evento E2E ${testInfo.project.name} ${Date.now()}`;

    await coordenadorPage.goto('/cronograma');
    await coordenadorPage.getByRole('button', { name: /novo evento/i }).click();
    const dialog = coordenadorPage.getByRole('dialog', { name: 'Novo evento' });
    await dialog.getByLabel('Título').fill(title);
    await dialog.getByTestId('event-category').selectOption('CAPACITACAO');
    await dialog.getByLabel('Início').fill(localDateTime(day, 9));
    await dialog.getByLabel('Fim').fill(localDateTime(day, 10));
    await dialog.getByRole('button', { name: 'Criar evento', exact: true }).click();

    await expect(dialog).toBeHidden();

    // O evento aparece no calendário com a categoria escolhida (no mês dele).
    if (day.getMonth() !== new Date().getMonth()) {
      await coordenadorPage.getByRole('button', { name: 'Próximo mês' }).click();
    }
    await expect(
      coordenadorPage.locator('[data-testid="calendar-event"][data-category="CAPACITACAO"]', {
        hasText: title,
      }),
    ).toBeVisible();

    // E na página inicial, em "Próximos Eventos".
    await coordenadorPage.goto('/dashboard');
    const upcoming = coordenadorPage.getByTestId('home-upcoming-events');
    await expect(upcoming.getByText(title)).toBeVisible();
    await expect(upcoming.getByText('Capacitação').first()).toBeVisible();
    await expect(upcoming.getByText('09:00').first()).toBeVisible();
  });
});
