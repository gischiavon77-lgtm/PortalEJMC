// @vitest-environment node
/**
 * Testes da trava dos E2E (`tests/e2e/support/db-guard.ts`): a preparação
 * e a limpeza dos E2E só podem tocar num banco local ou num projeto
 * Supabase listado em `E2E_ALLOWED_DB_REFS`; nunca em produção.
 */

import { describe, expect, it } from 'vitest';

import { assertE2EDatabase, checkE2EDatabase, supabaseRefOf } from '../e2e/support/db-guard';

const POOLER =
  'postgresql://postgres.devref123:senha@aws-0-us-west-2.pooler.supabase.com:5432/postgres';
const DIRECT = 'postgresql://postgres:senha@db.devref123.supabase.co:5432/postgres';
const PROD =
  'postgresql://postgres.prodref999:senha@aws-0-us-west-2.pooler.supabase.com:6543/postgres';

describe('supabaseRefOf', () => {
  it('lê o identificador do pooler e da conexão direta', () => {
    expect(supabaseRefOf(POOLER)).toBe('devref123');
    expect(supabaseRefOf(DIRECT)).toBe('devref123');
  });

  it('devolve null fora do Supabase ou com URL inválida', () => {
    expect(supabaseRefOf('postgresql://u:p@meu-servidor.com:5432/db')).toBeNull();
    expect(supabaseRefOf('não é url')).toBeNull();
  });
});

describe('checkE2EDatabase', () => {
  it('libera banco local sem configuração', () => {
    expect(checkE2EDatabase('postgresql://u:p@localhost:5432/db', {}).ok).toBe(true);
    expect(checkE2EDatabase('postgresql://u:p@127.0.0.1:51214/db', {}).ok).toBe(true);
  });

  it('libera o projeto listado em E2E_ALLOWED_DB_REFS (pooler e direta)', () => {
    const env = { E2E_ALLOWED_DB_REFS: 'outro, DevRef123' };
    expect(checkE2EDatabase(POOLER, env).ok).toBe(true);
    expect(checkE2EDatabase(DIRECT, env).ok).toBe(true);
  });

  it('recusa projeto Supabase sem a lista definida', () => {
    const res = checkE2EDatabase(POOLER, {});
    expect(res.ok).toBe(false);
    expect(!res.ok && res.reason).toMatch(/E2E_ALLOWED_DB_REFS não está definida/);
  });

  it('recusa projeto fora da lista (ex.: produção)', () => {
    const res = checkE2EDatabase(PROD, { E2E_ALLOWED_DB_REFS: 'devref123' });
    expect(res.ok).toBe(false);
  });

  it('recusa em ambiente de produção mesmo com banco liberado', () => {
    const env = { E2E_ALLOWED_DB_REFS: 'devref123' };
    expect(checkE2EDatabase(POOLER, { ...env, NODE_ENV: 'production' }).ok).toBe(false);
    expect(checkE2EDatabase(POOLER, { ...env, VERCEL: '1' }).ok).toBe(false);
    expect(checkE2EDatabase('postgresql://u:p@localhost/db', { VERCEL: '1' }).ok).toBe(false);
  });

  it('recusa banco remoto que não é Supabase e URL ausente ou inválida', () => {
    expect(checkE2EDatabase('postgresql://u:p@meu-servidor.com/db', {}).ok).toBe(false);
    expect(checkE2EDatabase(undefined, {}).ok).toBe(false);
    expect(checkE2EDatabase('lixo', {}).ok).toBe(false);
  });

  it('não confunde identificador parecido (sem correspondência parcial)', () => {
    expect(checkE2EDatabase(POOLER, { E2E_ALLOWED_DB_REFS: 'devref12' }).ok).toBe(false);
  });
});

describe('assertE2EDatabase', () => {
  it('lança erro com o motivo e sem expor a URL', () => {
    expect(() => assertE2EDatabase(PROD, { E2E_ALLOWED_DB_REFS: 'devref123' })).toThrow(/Recusado/);
    expect(() => assertE2EDatabase(PROD, {})).not.toThrow(/senha|prodref999/);
  });
});
