/**
 * Usuários de teste dos E2E.
 *
 * Cada projeto do Playwright (mobile, tablet, desktop) tem os SEUS
 * usuários, para que os três rodem em paralelo sem disputar o mesmo
 * estado (uma reserva por dia, um voto por enquete, bloqueio de login).
 *
 * Os emails usam o domínio reservado `example.com`: nunca chegam a uma
 * caixa real. A senha é aleatória e gerada a cada execução pelo
 * `global-setup.ts` (variável `E2E_PASSWORD`); não fica gravada em lugar
 * nenhum. Fora de uma execução, esses usuários ficam desativados.
 */

import type { Area, UserRole } from '@prisma/client';

export const E2E_PROJECTS = ['mobile', 'tablet', 'desktop'] as const;
export type E2EProject = (typeof E2E_PROJECTS)[number];

export const E2E_ROLES = {
  admin: { role: 'ADMIN', area: null, label: 'Admin' },
  diretor: { role: 'DIRETOR', area: 'VENDAS', label: 'Diretor' },
  coordenador: { role: 'COORDENADOR', area: 'VENDAS', label: 'Coordenador' },
  membro: { role: 'MEMBRO', area: 'VENDAS', label: 'Membro' },
  // Só para o teste de bloqueio após 5 tentativas.
  bloqueio: { role: 'MEMBRO', area: 'VENDAS', label: 'Bloqueio' },
} as const satisfies Record<string, { role: UserRole; area: Area | null; label: string }>;

export type E2ERole = keyof typeof E2E_ROLES;

/** Domínio de todos os emails criados pelos E2E. */
export const E2E_EMAIL_DOMAIN = 'example.com';

/** Prefixo dos emails criados pelo teste de cadastro (apagados na limpeza). */
export const E2E_SIGNUP_PREFIX = 'e2e.cadastro.';

export function e2eEmail(role: E2ERole, project: string): string {
  return `e2e.${role}.${project}@${E2E_EMAIL_DOMAIN}`;
}

export function e2eName(role: E2ERole, project: string): string {
  return `E2E ${E2E_ROLES[role].label} (${project})`;
}

export function e2ePassword(): string {
  const password = process.env.E2E_PASSWORD;
  if (!password) {
    throw new Error('E2E_PASSWORD não definida: os E2E devem rodar via `npm run test:e2e`.');
  }
  return password;
}

/** Todos os emails fixos de teste (todos os papéis × todos os projetos). */
export function allE2EEmails(): string[] {
  return E2E_PROJECTS.flatMap((project) =>
    (Object.keys(E2E_ROLES) as E2ERole[]).map((role) => e2eEmail(role, project)),
  );
}
