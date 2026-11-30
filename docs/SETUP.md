# Portal Interno EJMC — Setup local

Guia rápido para preparar o ambiente de desenvolvimento (Next.js 16 + React 19 + Prisma 7 + PostgreSQL).

## 1. Pré‑requisitos

- Node.js 22+ (exigido pelo cliente do Supabase Storage)
- npm 10+
- PostgreSQL 14+ rodando localmente (ou acesso a uma instância remota)

## 2. Instalar dependências

```bash
npm install
```

## 3. Variáveis de ambiente

Copie o exemplo e preencha com valores reais:

```bash
cp .env.local.example .env
```

Edite `.env` e ajuste pelo menos:

- `DATABASE_URL` — string de conexão PostgreSQL (`postgresql://user:pass@host:5432/portal_ejmc?schema=public`)
- `NEXTAUTH_SECRET` — gere com `openssl rand -base64 32`
- `NEXTAUTH_URL` — URL base local (`http://localhost:3000`)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — credenciais OAuth do Google (opcional para login local com email/senha)
- `RESEND_API_KEY` — necessário para emails de aprovação/rejeição
- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` — necessários para enviar e exibir arquivos (avatares, fotos, propostas). Sem eles, essas funções respondem 503. No projeto de desenvolvimento (`portal-ejmc-dev`, ver seção 4) os buckets `portal-imagens` e `portal-propostas` já existem; para um projeto novo, veja `docs/DEPLOY.md`, seção "Arquivos no Supabase Storage".

> Obs.: a Prisma CLI carrega as variáveis via `import 'dotenv/config'` em
> `prisma.config.ts`, que lê só o arquivo `.env` (não o `.env.local`). O
> projeto usa `.env`, lido tanto pelo Next.js quanto pela Prisma CLI.

## 4. Banco de dados de desenvolvimento (Supabase `portal-ejmc-dev`)

O `.env` aponta para o projeto Supabase **`portal-ejmc-dev`**, criado em
novembro de 2026 para desenvolvimento. Os buckets privados `portal-imagens`
e `portal-propostas` já existem nele.

A configuração do banco fica em `prisma.config.ts` (Prisma 7+ não aceita
mais `url` no `schema.prisma`). O schema é versionado pelas **10 migrações**
de `prisma/migrations/`:

```bash
# Mostra as migrações pendentes (só leitura)
npm run db:status

# Aplica as pendentes
npx prisma migrate deploy

# Dados iniciais (admin admin@ejmc.com, KPIs, configuração de infrações,
# computadores). Exige SEED_ADMIN_PASSWORD; não existe senha padrão.
SEED_ADMIN_PASSWORD='uma-senha-forte' npx prisma db seed
```

Para mudar o schema, edite `prisma/schema.prisma` e gere uma migração nova com
`npx prisma migrate dev --name <nome>`. Nunca use `prisma db push` em banco
compartilhado.

### Projeto pausado por inatividade

O plano gratuito do Supabase **pausa projetos sem uso** (cerca de uma semana
sem atividade). Pausado, o banco recusa conexões: o Prisma falha com
`ENOTFOUND`, "tenant/user ... not found" ou "Can't reach database server", e o
upload/download de arquivos também para.

Para restaurar:

1. Entre em [supabase.com/dashboard](https://supabase.com/dashboard) e abra o
   projeto `portal-ejmc-dev`.
2. Clique em **Restore project** e aguarde alguns minutos. Dados e buckets
   voltam como estavam.
3. Confira com `npm run db:status`.

Projeto pausado por muito tempo (cerca de 90 dias) pode deixar de poder ser
restaurado pelo painel; restaure assim que perceber.

## 5. Comandos úteis do Prisma

```bash
# Apenas validar o schema sem tocar no banco
npx prisma validate

# Formatar o schema in-place
npx prisma format

# (Re)gerar o client TypeScript a partir do schema
npx prisma generate

# Pré‑visualizar o SQL que seria gerado por uma migração a partir do zero
# (útil em revisão de código — não toca no banco)
npx prisma migrate diff --from-empty --to-schema=prisma/schema.prisma --script -o prisma/migration_preview.sql

# Abrir o GUI Prisma Studio
npx prisma studio
```

## 6. Rodar a aplicação

```bash
npm run dev      # http://localhost:3000
npm run test     # Vitest (unit + propriedade)
npm run test:e2e # Playwright (ver abaixo)
```

### Testes E2E (Playwright)

1. Instale o navegador uma vez: `npx playwright install chromium`.
2. Libere o banco de desenvolvimento: no `.env`, defina
   `E2E_ALLOWED_DB_REFS` com o identificador do projeto `portal-ejmc-dev`
   (o trecho antes de `.supabase.co` em `SUPABASE_URL`). **Nunca** coloque o
   projeto de produção.
3. Feche o `npm run dev` (os E2E fazem o build de produção e sobem
   `next start` na porta 3100; os dois usariam a pasta `.next`). O build leva
   uns 2 minutos.
4. Rode `npm run test:e2e`.

Os E2E usam o banco do `.env` (o `portal-ejmc-dev`). Antes de começar, criam
usuários de teste `e2e.<papel>.<viewport>@example.com` com uma senha
aleatória da execução; no fim, apagam o que esses usuários criaram e os
desativam. Nesse servidor de teste, email e Google Calendar ficam desligados.
O relatório fica em `playwright-report/` (`npx playwright show-report`).

**Trava de segurança:** os usuários de teste não vêm de nenhum seed; só a
preparação dos E2E os cria. Ela se recusa a rodar ("[e2e] Recusado: …") se o
banco não for local nem um projeto listado em `E2E_ALLOWED_DB_REFS`, ou se
`NODE_ENV=production` ou `VERCEL` estiverem definidas. Assim os E2E nunca
criam nem apagam dados em produção.

## 7. Troubleshooting

- **`Environment variable not found: DATABASE_URL`** → confira se `.env`
  está na raiz do projeto e se a variável está definida sem aspas extras.
- **`ENOTFOUND` / "tenant/user ... not found" / "Can't reach database server"**
  → o projeto Supabase provavelmente foi pausado por inatividade. Veja
  "Projeto pausado por inatividade" na seção 4.
- **`P3014` shadow database error** → o usuário do Postgres precisa de
  permissão `CREATEDB` para o Prisma criar o shadow database usado por
  `migrate dev`. Em Postgres locais, basta `ALTER USER seu_user CREATEDB;`.
- **`The datasource property url is no longer supported in schema files`** →
  significa que alguém adicionou `url = env(...)` de volta ao
  `schema.prisma`. Remova; a URL deve ficar apenas em `prisma.config.ts`.
