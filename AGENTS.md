# AGENTS.md

## Scope
- Monorepo-style repo, but only `backend/` is implemented (no `frontend/`). Root `README.md` is the product/API overview; trust code when docs disagree.
- Backend stack: Node ESM (`"type":"module"`), Express 5, TypeScript source run directly (`node src/index.ts`), Drizzle ORM + PostgreSQL.

## Commands (run in `backend/`)
- Install: `npm ci` (or `npm install`).
- Start app: `npm run run` (serves `http://localhost:3141`, Swagger at `/swagger/`).
- Init schema: `npm run init:db` (runs `drizzle-kit push`; script hardcodes `DATABASE_URL=postgresql://postgres@localhost:5432/postgres`).
- Reset local DB: `npm run reset:db` (requires `DATABASE_URL` in shell; truncates `accounts, users` with cascade).
- Unit tests: `npm run test:unit` (`node ./tests/unit/*.ts`; current unit test is scaffold/incomplete, not a passing suite).
- Integration tests: `npm run test:integration` (`node ./tests/integration/*.ts`; expects API already running on `localhost:3141` and a live DB).
- Docker: `docker compose up -d --build` (from `backend/`; exposes API `3141`, Postgres `5432`). Ensure ports 3141/5432 are free.

## Architecture / runtime facts
- Entry point: `backend/src/index.ts` (Express routes + in-process polling loop). DB logic: `src/db_handlers.ts`; query helpers: `src/db_helpers.ts`; schema: `src/db/schema.ts`; shared types: `src/types.ts`; OpenAPI spec: `src/openapi.yaml`.
- App keeps a single in-memory `user` (set by `/create_user`); there is no real auth/session. Most endpoints assume this state exists.
- Money I/O is asynchronous: `/handle_money_io` inserts a `WAITING` row (`deposit`/`withdrawls`/`sendings`); `index.ts` polls every 500ms and resolves via `dbh.resolve()`.
- Request/behavior quirks to preserve when editing: `io_type` values accepted by code are `deposit`, `withdrawl` (typo), `sending` (not `withdraw`). Several handlers call `broken_payload()`/`unauthenticated_request()` but do not always `return` after sending an error; avoid compounding this pattern.

## DB / config gotchas
- Schema source of truth is `src/db/schema.ts`. `src/db/schema.js` is stale/legacy; do not treat it as authoritative.
- DB connection is hardcoded to `postgresql://postgres@localhost:5432/postgres` inside `src/db_handlers.ts` and `src/db_helpers.ts`; `drizzle.config.ts` reads `process.env.DATABASE_URL`. Changes to DB config must consider both.
- `src/.env` exists with local defaults (`DATABASE_URL`, `N=3`); code does not consistently load it.

## Verification notes
- No lint/typecheck/format scripts or CI workflows are configured. Verify changes by running the relevant script and/or exercising endpoints against a local Postgres.
- For focused checks, run a single test file directly with `node ./tests/unit/unit_tests_db_handlers.ts` or `node ./tests/integration/integration_tests.ts` (integration requires running server + DB state).
