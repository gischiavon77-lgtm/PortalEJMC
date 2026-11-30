/**
 * Prisma Client singleton — Portal Interno EJMC
 *
 * Task 2.10: cliente único do Prisma compartilhado por toda a aplicação.
 *
 * Por que um singleton?
 *   Em desenvolvimento, o hot reload do Next.js re-executa módulos a cada
 *   alteração. Sem cache, cada reload criaria uma nova `PrismaClient`,
 *   abrindo conexões adicionais até esgotar o pool do Postgres. A solução
 *   recomendada pela documentação oficial é guardar a instância em
 *   `globalThis`.
 *
 *   Guardamos também em PRODUÇÃO: no Next.js 16 (Turbopack) este módulo
 *   aparece em mais de um pacote do servidor (páginas e rotas de API), e
 *   cada cópia criava seu próprio cliente com pool de conexões. No mesmo
 *   processo eram dois pools, acima do limite de 15 clientes do pooler do
 *   Supabase em modo sessão (erro EMAXCONNSESSION). Com o `globalThis`,
 *   todas as cópias usam o mesmo cliente.
 *
 * Driver adapter (Prisma 7):
 *   A partir do Prisma 7 a `PrismaClient` exige um driver adapter — não há
 *   mais o engine binário "library" como padrão. Usamos `@prisma/adapter-pg`
 *   sobre o driver `pg` para PostgreSQL/Supabase, lendo `DATABASE_URL` do
 *   ambiente (definida em `.env.local`).
 *
 * Logs:
 *   - Em desenvolvimento, registramos `query`, `warn` e `error` para
 *     facilitar debug (por exemplo, identificar queries N+1).
 *   - Em produção, apenas `error` para reduzir ruído nos logs.
 *
 * Uso:
 *   import prisma from '@/lib/prisma';            // default export
 *   import { prisma } from '@/lib/prisma';        // named export equivalente
 *
 * Ambos apontam para a mesma instância.
 */

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const createPrismaClient = (): PrismaClient => {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.error('[prisma] DATABASE_URL não está definida!');
    // Retorna um client "morto" que falhará com mensagem clara na primeira query.
    // Não lançamos aqui porque o módulo pode ser importado durante o build estático.
    const adapter = new PrismaPg({ connectionString: '' });
    return new PrismaClient({ adapter });
  }

  // Garante SSL para Render/Supabase em produção
  const url = connectionString.includes('sslmode=')
    ? connectionString
    : connectionString + (connectionString.includes('?') ? '&sslmode=require' : '?sslmode=require');

  const adapter = new PrismaPg({ connectionString: url });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'production' ? ['error'] : ['query', 'warn', 'error'],
  });
};

// Cache na global: hot reload em dev e várias cópias do módulo no build.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

// Em todos os ambientes (ver cabeçalho): um cliente só por processo.
globalForPrisma.prisma = prisma;

export default prisma;
