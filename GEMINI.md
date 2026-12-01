# `cache-money-api` (`GEMINI.md`)

Next.js 14 App Router + Prisma 5 backend REST API backed by PostgreSQL (Neon/Postgres), deployed to Vercel (`https://cache-money-api.vercel.app`).

## Folder Map
- `prisma/` — Prisma schema and PostgreSQL data models ([GEMINI.md](file:///D:/Expense%20Manager/cache-money-api/prisma/GEMINI.md))
- `src/` — Next.js App Router pages, REST route handlers, and shared server utilities ([GEMINI.md](file:///D:/Expense%20Manager/cache-money-api/src/GEMINI.md))

## Rules
1. `package.json` runs `prisma generate && next build` on `build`; always validate schema changes (`npx prisma validate`) before deploying.
2. Never commit `.env` or secret keys (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`). Keep `.env.example` updated when new env vars are added.
3. Validate request bodies with `zod` and use parameterized Prisma queries via `src/lib/prisma.ts`.
4. All protected API endpoints must verify identity/signature cleanly (session auth or `X-Webhook-Secret` for future n8n automation routes).
