# DATACORE

DATACORE is a demonstration frontend for an internal fiber-optic network management system for PT Aplikanusa Lintasarta. It includes inventory, relationship, topology, and tracing screens backed by fictional local records. It contains no production network data and is not connected to a backend.

## Requirements

- Node.js 20.19+, 22.12+, or 24.0+ (supported by the installed Prisma 7.10.1 package)
- npm
- PostgreSQL for future database-backed work

## Getting started

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Several inventory, tracing, and topology views now use the NestJS API; dashboard/settings and other unintegrated areas may still show demonstration data. API-backed views do not fall back to fixtures when requests fail.

## NestJS backend

The separate NestJS application is under `apps/backend/`; it has its own `package.json`, lockfile, dependencies, and MySQL Prisma schema. Its API uses the `/api/v1` prefix. The Next.js server requires `BACKEND_API_URL` to point to that base URL; for the local port setup below, use `http://localhost:3001/api/v1`.

From `apps/backend/`, install the locked dependencies with `npm ci`, configure an authorized local development MySQL `DATABASE_URL` and `JWT_SECRET` through a protected local environment, then run:

```powershell
$env:PORT = "3001"
npm run start:dev
```

Port 3001 avoids the frontend's default port 3000. No backend dependencies or database migrations are run as part of the frontend setup.

The backend connects to MySQL during startup and requires `JWT_SECRET`; it will not serve API requests without its required configuration. The root Prisma scaffold uses PostgreSQL and also names its connection variable `DATABASE_URL`. Do not reuse the root PostgreSQL example for the backend or point either application at production. Login is required; API-backed requests use the HttpOnly session cookie to forward a bearer token.

## Database tooling

Prisma is configured for PostgreSQL, but the schema is provisional and the UI does not use it. `.env.example` contains a placeholder `DATABASE_URL`; replace it only with an authorized PostgreSQL URL when database-backed work is approved. `.env` is ignored by Git; never commit credentials. Prisma client generation does not connect to a database. Migrations and operational tables remain deferred until the network relationships are confirmed.

## Validation

```powershell
npm test
npm run lint
npm run typecheck
npm run build
```

## Project layout

```text
apps/backend/           Separate NestJS API; MySQL schema and dependencies
src/
  app/                 App Router routes and layout
  components/          Application shell and shared UI
  features/            Dashboard, inventory, network, and settings screens
  lib/api/             Shared API helpers (no resource route handlers yet)
  lib/db/              Provisional Prisma client
  mocks/               Fictional frontend demonstration records
  schemas/             Shared Zod validation schemas
  types/               Shared TypeScript types
prisma/                 Provisional PostgreSQL schema
docs/                   Project and domain documentation
```

Feature-specific validation schemas live with their feature. The inventory, topology, and tracing screens currently demonstrate local mock behavior; the API helpers and Prisma setup are foundations, not completed backend features.

## Database preparation

Prisma ORM 7 is configured for PostgreSQL. Provisional models and Zod schemas are implemented, but no database is configured and no migration has been applied. Run `npm run db:generate` after changing the Prisma schema. Review [docs/DATABASE_DESIGN.md](./docs/DATABASE_DESIGN.md), [docs/DATABASE_APPROVAL_CHECKLIST.md](./docs/DATABASE_APPROVAL_CHECKLIST.md), and [docs/OPEN_QUESTIONS.md](./docs/OPEN_QUESTIONS.md) before applying a migration or building database-backed features.

## Documentation

- [Project overview](./docs/PROJECT_OVERVIEW.md)
- [Requirements](./docs/REQUIREMENTS.md)
- [System architecture](./docs/SYSTEM_ARCHITECTURE.md)
- [Open questions](./docs/OPEN_QUESTIONS.md)
- [Monorepo migration audit](./docs/MONOREPO_MIGRATION_AUDIT.md)
- [Frontend/backend compatibility](./docs/FRONTEND_BACKEND_COMPATIBILITY.md)
- [Monorepo migration plan](./docs/MONOREPO_MIGRATION_PLAN.md)
