import { test, expect } from './fixtures';
import { E2E_PROJECTS } from './support/e2e-users';

/**
 * E2E: reserva de computadores (Task 21.6).
 * Só se reserva para hoje, em dia útil, uma por pessoa por dia.
 *
 * Cada viewport usa computadores diferentes (1–3 para reservar, 4–6 para
 * a segunda tentativa), para as três execuções paralelas não disputarem
 * o mesmo PC. Em fim de semana o teste é pulado.
 */

function todayInSaoPaulo(): { iso: string; weekday: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { iso: `${get('year')}-${get('month')}-${get('day')}`, weekday };
}

test.describe('Reserva de computadores', () => {
  test('reserva para hoje, recusa a segunda no mesmo dia e cancela', async ({
    membroPage,
  }, testInfo) => {
    const { weekday } = todayInSaoPaulo();
    test.skip(weekday === 0 || weekday === 6, 'Reservas só valem em dia útil.');

    const index = E2E_PROJECTS.indexOf(testInfo.project.name as (typeof E2E_PROJECTS)[number]);
    const firstPc = index + 1;
    const secondPc = index + 4;
    const available = (pc: number) =>
      membroPage.getByRole('button', {
        name: new RegExp(`^Disponível — PC ${pc} em .*Clique para reservar\\.$`),
      });

    const confirm = membroPage.getByRole('dialog', { name: 'Confirmar Reserva' });
    const cancel = membroPage.getByRole('dialog', { name: 'Cancelar Reserva' });
    const anyOwnToday = membroPage.getByRole('button', {
      name: /^Sua reserva no PC .*Clique para cancelar\.$/,
    });

    await membroPage.goto('/reservas');
    await expect(membroPage.getByRole('heading', { level: 1, name: 'Reservas' })).toBeVisible();

    // 0. Sobra de uma tentativa anterior (retry): cancela antes de começar.
    if (await anyOwnToday.count()) {
      await anyOwnToday.first().click();
      await cancel.getByRole('button', { name: 'Cancelar Reserva' }).click();
      await expect(cancel).toBeHidden();
      await expect(anyOwnToday).toHaveCount(0);
    }

    // 1. Reserva o primeiro PC
    await available(firstPc).click();
    await expect(confirm).toContainText(`PC ${firstPc}`);
    await confirm.getByRole('button', { name: 'Confirmar' }).click();
    await expect(membroPage.getByText('Reserva realizada com sucesso!')).toBeVisible();
    await expect(confirm).toBeHidden();

    const mine = membroPage.getByRole('button', {
      name: new RegExp(`^Sua reserva no PC ${firstPc} em .*Clique para cancelar\\.$`),
    });
    await expect(mine).toBeVisible();

    // 2. Segunda reserva no mesmo dia é recusada
    await available(secondPc).click();
    await expect(confirm).toContainText(`PC ${secondPc}`);
    await confirm.getByRole('button', { name: 'Confirmar' }).click();
    await expect(membroPage.getByText(/já possui uma reserva para este dia/i)).toBeVisible();

    // 3. Cancela a reserva e o PC volta a ficar disponível
    await expect(confirm).toBeHidden();
    await mine.click();
    await cancel.getByRole('button', { name: 'Cancelar Reserva' }).click();
    await expect(membroPage.getByText('Reserva cancelada com sucesso!')).toBeVisible();
    await expect(available(firstPc)).toBeVisible();
  });
});
