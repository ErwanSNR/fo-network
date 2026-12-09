# DATACORE Monorepo Migration Plan and Execution Record

## Target structure

```text
DATACORE/
├── apps/
│   └── backend/          # NestJS 11, Prisma 6 / MySQL
│       ├── src/
│       ├── prisma/
│       ├── test/
│       ├── package.json
│       └── package-lock.json
├── src/                  # Existing Next.js frontend remains at root
├── public/
├── prisma/               # Separate Prisma 7 / PostgreSQL scaffold
├── docs/
│   ├── MONOREPO_MIGRATION_AUDIT.md
│   ├── FRONTEND_BACKEND_COMPATIBILITY.md
│   └── MONOREPO_MIGRATION_PLAN.md
├── package.json          # Frontend only
└── package-lock.json     # Frontend only
```

## Execution record

### Git history

1. Rechecked both source branches, HEADs, statuses, remotes, target path, and external backup before mutation. The file-level SHA-256 inventory matched the source trees.
2. Cloned frontend `master` to an isolated directory under `C:\Users\LEGION\DATACORE-MONOREPO-BACKUP-20261203\history-import`.
3. Ran a no-squash `git subtree add --prefix=apps/backend` for backend `main` in that clone.
4. Verified the resulting merge's first parent was frontend commit `2dca4cc54be846ed7f6ac316f512fc2618e438b6` and second parent was backend commit `c4380b9942641869546b69373ce3a08a9e2c71e0`.
5. Fetched that isolated commit into the target without tags or a new remote and fast-forwarded target `master` to `39f7f5623742798ae7cc2fc93878dad3d708e390`.

The backend's two original commits and hashes are preserved and reachable. No push or history rewrite occurred. The original backend working-tree changes are not represented as commits; they remain uncommitted in `apps/backend/`.

### Working-tree snapshot

- Compared the backend source snapshot against the imported `main` tree before copying.
- Overlaid 47 tracked file modifications and copied the reviewed untracked `apps/backend/.vscode/launch.json`.
- Preserved the tracked deletion of `apps/backend/docs/PRISMA_GENERATION_FIX_REPORT.md`.
- Nineteen snapshot files already matched the imported baseline and were skipped.
- Excluded `.git`, `.env`, `node_modules`, `dist`, coverage, caches, and generated artifacts. Backend `package.json`, lockfile, schema, Prisma config, migrations, tests, and source files were preserved.
- Confirmed copied files against the external SHA-256 snapshot. No nested `.git` directory exists.

The frontend's pre-existing changes were not overwritten. The full before-migration status/path/hash inventories and recovery bundles are outside both repositories at `C:\Users\LEGION\DATACORE-MONOREPO-BACKUP-20261203`.

## Configuration and dependency isolation

- Do not add npm workspaces or hoist dependencies in this phase.
- Run frontend package scripts from the repository root; run backend scripts from `apps/backend`.
- The root `tsconfig.json` excludes `apps/backend` so frontend checks remain scoped to the frontend.
- The backend's own `.gitignore` excludes `.env`; the root `.gitignore` continues to exclude frontend environment files while allowing its placeholder `.env.example`.
- The frontend PostgreSQL Prisma scaffold and backend MySQL Prisma schema/config/migrations remain separate. No migration, database provider, API behavior, or authentication implementation was changed.
- No backend dependencies were installed during migration. The `apps/backend/node_modules` directory is intentionally absent.

## Validation record

| Check | Result |
|---|---|
| Frontend `npm test` | Passed: 15 tests |
| Frontend `npx tsc --noEmit` | Passed after TypeScript project isolation |
| Frontend `npm run lint` | Passed |
| Frontend `npm run build` | Passed |
| Backend `npm test` | Blocked: `jest` is unavailable because dependencies were not installed |
| Backend `npm run build` | Blocked: `nest` is unavailable because dependencies were not installed |
| Backend lint | Not run; the script includes `--fix` |
| Database/migration verification | Not run; no database was contacted |
| Browser/API end-to-end verification | Not run |

## Rollback and recovery

- The frontend original commit and all original backend files remain in their original repository directories. The external backup contains verified Git bundles, patches, status inventories, and file hashes.
- Do not reset or clean the target branch. To inspect the pre-import frontend state, create a separate worktree at `2dca4cc54be846ed7f6ac316f512fc2618e438b6`; use the external snapshot to restore any uncommitted frontend work only after file-by-file comparison.
- To discard the monorepo attempt, preserve the current target worktree and use the untouched original repositories as the source of truth. Do not delete either repository or the external backup.
- Backend uncommitted changes can be reconstructed from `snapshots\backend` and `backend-working-tree.patch`; the deleted report and untracked launch config are explicitly represented in the preserved inventory.

## Remaining gates

1. Install backend dependencies in an approved QA environment, then run backend tests and build.
2. Provide authorized development-only MySQL and JWT configuration securely; do not use production secrets.
3. Confirm migration state before any database operation.
4. Review the compatibility matrix and obtain operational approval for the domain semantics before progressive API integration.
5. Keep frontend mock data until each corresponding backend contract is verified.

## Run independently

Frontend, from `C:\Users\LEGION\DATACORE`:

```powershell
npm run dev
```

Backend, after installing its locked dependencies and supplying valid local environment configuration, from `C:\Users\LEGION\DATACORE\apps\backend`:

```powershell
$env:PORT = "3001"
npm run start:dev
```

The backend defaults to port 3000, as does the frontend. The backend requires a valid MySQL `DATABASE_URL` and `JWT_SECRET`; provide them through a protected local environment or approved secret manager. Do not put actual values in source control or the frontend environment.
