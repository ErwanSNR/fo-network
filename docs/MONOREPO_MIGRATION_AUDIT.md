# DATACORE Monorepo Migration Audit

## Status and scope

**Phase 1 audit:** completed. **Phase 2 consolidation:** completed locally after explicit approval. This report separates verified repository facts from unverified runtime/database assumptions. No database was contacted, no migration was run, and nothing was committed or pushed.

## Current architecture

- The Next.js 16 / React 19 / TypeScript frontend remains at the repository root. Its current pages use local mock data; it does not call the backend.
- The NestJS 11 / TypeScript backend is at `apps/backend/`.
- The applications retain separate package manifests, lockfiles, dependencies, TypeScript/Nest configuration, Prisma schemas, and environment configuration.
- The frontend Prisma 7.10.1 schema is a provisional PostgreSQL scaffold. The backend Prisma 6.19.3 schema is the MySQL operational schema. They were not merged or changed.

## Repository and Git preservation

### Verified before import

- Frontend target: branch `master`, original HEAD `2dca4cc54be846ed7f6ac316f512fc2618e438b6`; 9 modified tracked files and 61 untracked files.
- Backend source: branch `main`, HEAD `c4380b9942641869546b69373ce3a08a9e2c71e0`; 47 modified tracked files, one tracked deletion, and untracked `.vscode/launch.json`.
- The frontend had no configured Git remote. The backend's existing `origin` remains in the original backend repository. No remote was added or changed in the target.
- The full pre-migration path/status inventory, working-tree patches, Git bundles, and SHA-256 snapshots are preserved outside both repositories at `C:\Users\LEGION\DATACORE-MONOREPO-BACKUP-20261203`.

### Verified after import

- Backend history was imported without squashing through `git subtree add --prefix=apps/backend` in an isolated frontend clone, then fast-forwarded into target `master`.
- The local subtree merge is `39f7f5623742798ae7cc2fc93878dad3d708e390`. Its first parent is the original frontend HEAD; its second parent is the original backend `main` tip. Both backend commits and their original hashes are reachable from the target.
- The backend's current working-tree snapshot was applied separately: 47 tracked edits, the existing tracked deletion, and the reviewed untracked `.vscode/launch.json` remain uncommitted in the monorepo. The original backend repository's final HEAD and working-tree status match preflight. A temporary documentation path error created three report files there; those exact files were removed immediately and their absence/status were verified.
- The frontend's pre-existing modified and untracked work remains present. No existing work was staged as part of the snapshot overlay.
- No nested Git repository exists under `apps/backend`.

Uncommitted work has no commit history to import; it is preserved as working-tree changes and in the external snapshot. The backend's deleted `docs/PRISMA_GENERATION_FIX_REPORT.md` remains deleted in `apps/backend/`.

## Dependencies and configuration

| Application | Runtime/framework | Database package/provider | Scripts |
|---|---|---|---|
| Frontend root | Next.js 16.4.6, React 19.3.0, TypeScript | Prisma 7.10.1, PostgreSQL scaffold | `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `db:generate` |
| `apps/backend` | NestJS 11, TypeScript | Prisma 6.19.3, MySQL | `start`, `start:dev`, `start:prod`, `build`, `test`, `test:e2e`, `lint` |

Each package retains its own lockfile. No npm workspace or dependency hoisting was introduced. The backend lint script invokes ESLint with `--fix`; it was intentionally not run.

The backend working-tree copy excludes `.git`, `.env`, `node_modules`, `dist`, coverage, caches, and generated output. The root and backend `.gitignore` rules exclude environment files; the reviewed `.vscode/launch.json` uses `${workspaceFolder}` and `localhost:8080`, with no secret values or user-specific absolute paths.

The root `tsconfig.json` now excludes `apps/backend`, so the frontend TypeScript project does not compile backend files with frontend dependencies. This is a monorepo-isolation adjustment, not a backend source change.

## Database facts and unknowns

### Verified

- The frontend Prisma schema declares `provider = "postgresql"` and is loaded through `prisma7.config.ts`.
- The backend Prisma schema declares `provider = "mysql"` and contains models `Site`, `Client`, `Cable`, `CableEnd`, `Tube`, `Core`, `Closure`, `Splice`, `Circuit`, `AppUser`, and `AuditLog`.
- The backend migration `prisma/migrations/20261130023110_initk/migration.sql` and migration lock file were preserved.
- The backend config reads `DATABASE_URL`; backend startup/auth configuration also requires `JWT_SECRET`. No actual credentials were copied or displayed.
- The root frontend `.env.example` contains a placeholder, not a credential. The backend's original `.env` remains in its original repository and was not copied.

### Unknown / not verified

- Whether either database is provisioned or reachable.
- Whether the backend migration has been applied to any database.
- Whether the frontend PostgreSQL scaffold has ever been applied.
- Whether current backend API behavior matches production operational procedures.

No schema, provider, migration, API contract, authentication behavior, or network semantics were changed.

## QA state

- Frontend `npm test`: passed (15 tests).
- Frontend `npx tsc --noEmit`: passed after isolating `apps/backend` in the root TypeScript configuration.
- Frontend `npm run lint`: passed.
- Frontend `npm run build`: passed; all App Router routes were generated.
- Backend `npm test` and `npm run build`: blocked because backend dependencies were intentionally not installed/copied; `jest` and `nest` are unavailable under `apps/backend`. No package install was performed.
- Backend lint was not run because its script performs automatic fixes.
- No browser, end-to-end, live API, authentication, or database verification was performed.

## QA blockers and recommendations

1. Install backend dependencies from `apps/backend/package-lock.json` in an approved local QA environment, then rerun backend tests and build. Do not copy the original `node_modules`.
2. Obtain authorized development MySQL configuration for `DATABASE_URL` and `JWT_SECRET` through a protected local environment or secret manager. Do not use production credentials.
3. Confirm migration state against an approved development database before any migration action.
4. Validate ID mappings, statuses, relationships, and splice/tracing semantics with the network-domain owner before integration.
5. Add frontend API integration only after individual backend request/response contracts are verified. The current frontend remains mock-based.
