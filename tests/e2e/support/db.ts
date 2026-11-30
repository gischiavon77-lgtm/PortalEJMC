/**
 * Acesso ao banco para preparar e limpar os E2E.
 *
 * Usa o mesmo `DATABASE_URL` do app (lido do `.env`) e a mesma regra de
 * SSL de `src/lib/prisma.ts`, mas sem log de queries.
 *
 * Antes de conectar, `assertE2EDatabase` (`db-guard.ts`) recusa qualquer
 * banco que não seja local ou um projeto listado em `E2E_ALLOWED_DB_REFS`;
 * em produção, os E2E não rodam.
 *
 * Só mexe em dados dos usuários de teste (`e2e.*@example.com`):
 *   - `prepareE2EUsers`: cria/atualiza os usuários, ativa, zera o bloqueio
 *     de login e grava a senha da execução.
 *   - `cleanupE2EData`: apaga o que esses usuários criaram (comunicados,
 *     enquetes, votos, eventos, reservas, publicações), apaga as contas
 *     criadas pelo teste de cadastro e desativa os usuários de teste.
 */

import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

import { assertE2EDatabase } from './db-guard';

import {
  E2E_EMAIL_DOMAIN,
  E2E_PROJECTS,
  E2E_ROLES,
  E2E_SIGNUP_PREFIX,
  allE2EEmails,
  e2eEmail,
  e2eName,
  type E2ERole,
} from './e2e-users';

export function createE2EPrisma(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  assertE2EDatabase(connectionString, process.env);
  if (!connectionString) throw new Error('DATABASE_URL não está definida no .env.');
  const url = connectionString.includes('sslmode=')
    ? connectionString
    : connectionString + (connectionString.includes('?') ? '&sslmode=require' : '?sslmode=require');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

export async function prepareE2EUsers(prisma: PrismaClient, password: string): Promise<void> {
  const passwordHash = await bcrypt.hash(password, 10);
  for (const project of E2E_PROJECTS) {
    for (const key of Object.keys(E2E_ROLES) as E2ERole[]) {
      const { role, area } = E2E_ROLES[key];
      const email = e2eEmail(key, project);
      const data = {
        name: e2eName(key, project),
        passwordHash,
        role,
        area,
        status: 'ACTIVE' as const,
        failedAttempts: 0,
        firstFailedAttemptAt: null,
        lockedUntil: null,
      };
      await prisma.user.upsert({ where: { email }, update: data, create: { email, ...data } });
    }
  }
}

export async function cleanupE2EData(prisma: PrismaClient): Promise<void> {
  const signupUsers = await prisma.user.findMany({
    where: { email: { startsWith: E2E_SIGNUP_PREFIX, endsWith: `@${E2E_EMAIL_DOMAIN}` } },
    select: { id: true },
  });
  const fixedUsers = await prisma.user.findMany({
    where: { email: { in: allE2EEmails() } },
    select: { id: true },
  });
  const ids = [...fixedUsers, ...signupUsers].map((u) => u.id);
  if (ids.length === 0) return;

  const byUser = { in: ids };
  await prisma.$transaction([
    prisma.pollVote.deleteMany({ where: { userId: byUser } }),
    prisma.poll.deleteMany({ where: { createdById: byUser } }),
    prisma.announcement.deleteMany({ where: { authorId: byUser } }),
    prisma.event.deleteMany({ where: { createdById: byUser } }),
    prisma.reservation.deleteMany({ where: { userId: byUser } }),
    prisma.post.deleteMany({ where: { authorId: byUser } }),
    prisma.user.deleteMany({ where: { id: { in: signupUsers.map((u) => u.id) } } }),
    prisma.user.updateMany({
      where: { id: { in: fixedUsers.map((u) => u.id) } },
      data: {
        status: 'INACTIVE',
        failedAttempts: 0,
        firstFailedAttemptAt: null,
        lockedUntil: null,
      },
    }),
  ]);
}
