/**
 * Limpeza global dos E2E (roda uma vez, no fim): apaga os dados criados
 * pelos usuários de teste e os desativa. Ver `cleanupE2EData`.
 */

import { cleanupE2EData, createE2EPrisma } from './support/db';

export default async function globalTeardown(): Promise<void> {
  const prisma = createE2EPrisma();
  try {
    await cleanupE2EData(prisma);
  } finally {
    await prisma.$disconnect();
  }
}
