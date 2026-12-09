# System Architecture

## Application structure

The project uses the Next.js App Router under `src/app`. Shared presentation components are in `src/components` (`app-shell.tsx` and `ui.tsx`). Feature UI and validation schemas are grouped under `src/features/<feature>/`.

```text
src/
  app/                         Routes and layouts (no API route handlers yet)
  components/                  Application shell and shared UI components
  features/<feature>/           Feature UI and feature-owned schemas
  lib/
    api/                       Shared API responses, errors, request IDs, validation, pagination
    db/prisma.ts                PostgreSQL Prisma client
    utils/                      Shared framework-independent utilities
  schemas/                      Shared Zod schemas
  types/                        Shared TypeScript types
  mocks/network.ts              Fictional frontend demonstration data
prisma/
  schema.prisma                 Provisional PostgreSQL domain models
  migrations/                   Not present; no migration has been applied
docs/
```

Future route handlers should use the shared helpers in `src/lib/api` and call feature services; data access should remain behind the Prisma client in `src/lib/db`. No API route handlers or feature services exist yet. Any future Prisma-dependent App Router handler must use the Node.js runtime. Add server-only cross-feature modules only when a concrete need exists. Keep shared types minimal and prefer feature-owned types where possible.

## Technology decisions

- **Next.js App Router:** the project’s route and server-rendering foundation.
- **TypeScript strict mode:** catches invalid data handling at compile time.
- **Tailwind CSS:** utility-first styling without adding a component framework.
- **PostgreSQL and Prisma ORM 7:** relational storage and typed database access. Prisma 7 requires a PostgreSQL driver adapter; the project uses `@prisma/adapter-pg`.
- **Zod:** runtime validation for manually entered data and API boundaries.
- **Topology visualization:** the current UI uses a schematic mock graph; React Flow is not installed and remains deferred until operational visualization requirements are defined.

## Database preparation and entity concepts

`prisma/schema.prisma` contains provisional models for cable inventory, closures, explicit connection events/endpoints, and client/core associations. The proposed relationships and remaining decisions are described in [DATABASE_DESIGN.md](./DATABASE_DESIGN.md). `prisma7.config.ts` reads `DATABASE_URL` from the environment, and `.env.example` shows the placeholder local variable. No database URL is configured in this workspace and no migration has been applied. Generate the client with `npm run db:generate`; the generated output is ignored by Git.

The currently implemented provisional entities and relationships, all subject to confirmation:

- **Cable → Tube → Core:** one cable contains multiple tubes; each tube contains multiple individual cores. Core identity should be scoped to its physical cable/tube, not inferred from a repeated number elsewhere.
- **Closure ↔ Cable:** a closure can contain multiple cables. A cable may appear at multiple closures along its route, so the exact placement/segment relationship needs domain confirmation before modeling.
- **SpliceConnection:** an explicit connection record between core endpoints. The model must preserve whether the condition is pass-through, spliced, or branching; it must not infer links from core numbers. Whether this is best represented as pairwise edges or a multi-endpoint event depends on validated branching and splice workflows.
- **Client ↔ Core via ClientConnection:** a client connection records the relationship between a client and one or more cores. It may need a path/termination record so a client is considered connected only when all required links are documented. Do not enforce one core per client.
- **Statuses:** allocation state and operational state must be separate fields or related records with independently agreed vocabularies.

Physical asset placement and logical core connectivity should be represented as distinct concepts. A closure’s cable inventory alone does not establish a core splice or a client connection.

## Environment and secret handling

The current mock UI does not require environment variables or a database connection. `DATABASE_URL` is required if server code initializes the Prisma client. `.env.example` contains a placeholder only; supply an authorized PostgreSQL URL through an ignored `.env` file or the deployment secret manager only when database-backed work is approved. Never add a `NEXT_PUBLIC_` prefix to database credentials.

## Evolution path

Before treating the models as final or applying migrations, resolve the open questions and agree on a data dictionary and representative technician workflows. Then review entity cardinalities, connection semantics, and audit needs; approve and apply the schema to a development database; add validated record-entry services; then replace the demo trace and topology data paths with backend-backed operational behavior.
