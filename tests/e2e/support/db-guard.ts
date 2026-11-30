/**
 * Trava dos E2E: só deixa a preparação/limpeza tocar num banco liberado.
 *
 * Os E2E criam usuários de teste e apagam o que eles criaram. Isso nunca
 * pode acontecer em produção, então a regra é de lista branca:
 *
 *   - Banco local (`localhost`, `127.0.0.1`, `::1`): liberado.
 *   - Banco do Supabase: liberado só se o identificador do projeto
 *     (o `<ref>` de `postgres.<ref>` no pooler ou de `db.<ref>.supabase.co`
 *     na conexão direta) estiver em `E2E_ALLOWED_DB_REFS` (lista separada
 *     por vírgula, definida no `.env` de quem desenvolve).
 *   - Qualquer outro caso, ou ambiente de produção (`NODE_ENV=production`
 *     ou `VERCEL` definida): recusado.
 *
 * O identificador do projeto de desenvolvimento não fica no código, para
 * não expô-lo no repositório. Função pura, coberta por
 * `tests/unit/e2e-db-guard.test.ts`.
 */

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export type E2EDatabaseCheck = { ok: true; target: string } | { ok: false; reason: string };

/** Identificador do projeto Supabase na URL do banco, ou `null`. */
export function supabaseRefOf(databaseUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    return null;
  }
  const direct = url.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i);
  if (direct) return direct[1].toLowerCase();
  if (url.hostname.endsWith('.pooler.supabase.com')) {
    const user = decodeURIComponent(url.username);
    const pooled = user.match(/^[^.]+\.([a-z0-9]+)$/i);
    if (pooled) return pooled[1].toLowerCase();
  }
  return null;
}

/** Variáveis de ambiente que a trava consulta. */
export type E2EGuardEnv = { NODE_ENV?: string; VERCEL?: string; E2E_ALLOWED_DB_REFS?: string };

export function checkE2EDatabase(
  databaseUrl: string | undefined,
  env: E2EGuardEnv,
): E2EDatabaseCheck {
  if (env.NODE_ENV === 'production' || env.VERCEL) {
    return { ok: false, reason: 'ambiente de produção (NODE_ENV=production ou VERCEL).' };
  }
  if (!databaseUrl) return { ok: false, reason: 'DATABASE_URL não está definida.' };

  let host: string;
  try {
    host = new URL(databaseUrl).hostname;
  } catch {
    return { ok: false, reason: 'DATABASE_URL não é uma URL válida.' };
  }
  if (LOCAL_HOSTS.has(host)) return { ok: true, target: 'banco local' };

  const ref = supabaseRefOf(databaseUrl);
  if (!ref) {
    return { ok: false, reason: 'o banco não é local nem um projeto Supabase reconhecível.' };
  }
  const allowed = (env.E2E_ALLOWED_DB_REFS ?? '')
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) {
    return {
      ok: false,
      reason:
        'E2E_ALLOWED_DB_REFS não está definida. Coloque no .env o identificador do projeto ' +
        'Supabase de desenvolvimento (o mesmo que aparece em SUPABASE_URL).',
    };
  }
  if (!allowed.includes(ref)) {
    return {
      ok: false,
      reason: 'o projeto Supabase do DATABASE_URL não está em E2E_ALLOWED_DB_REFS.',
    };
  }
  return { ok: true, target: 'projeto Supabase liberado em E2E_ALLOWED_DB_REFS' };
}

/** Lança erro (e interrompe os E2E) se o banco não estiver liberado. */
export function assertE2EDatabase(databaseUrl: string | undefined, env: E2EGuardEnv): void {
  const check = checkE2EDatabase(databaseUrl, env);
  if (!check.ok) {
    throw new Error(
      `[e2e] Recusado: ${check.reason} Os E2E criam e apagam dados de teste e só rodam ` +
        'num banco de desenvolvimento liberado (ver docs/SETUP.md, "Testes E2E").',
    );
  }
}
