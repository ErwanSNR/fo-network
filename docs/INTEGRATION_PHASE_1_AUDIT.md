# DATACORE Integration Phase 1 Audit

## Scope and evidence

This audit is based on the current DATACORE working tree. It was inspected read-only before implementation. The worktree already contains user-owned tracked modifications, a tracked deletion, and untracked files; none were reverted or overwritten. No server, test, database, or remote service was contacted during this audit.

The endpoint and response shapes below are verified from NestJS controllers, DTOs, services, interceptors, and Prisma models. Live payloads and database contents have not been verified.

## Architecture

- Frontend: Next.js App Router under `src/app`; pages wrap feature components. The cable page is `src/app/cables/page.tsx`, which currently renders `src/features/inventory/cable-inventory.tsx`.
- Backend: NestJS 11 under `apps/backend`, global prefix `/api/v1`, Swagger at `/api/docs`, Prisma 6 and MySQL. Backend `main.ts` enables CORS without explicit options and defaults to port 3000.
- Existing frontend pages use fictional records from `src/mocks/network.ts`. `CableRecord` in `src/types/frontend.ts` uses a string ID and fields such as area, start/end display labels, length in km and cable operational status. The cable form only changes in-memory component state.
- Existing frontend API utilities under `src/lib/api` provide request IDs, JSON response helpers, Zod request parsing, UUID/pagination helpers and Prisma-error mapping. There is no backend HTTP client, login route, or `route.ts` handler under `src/app`.
- The existing root Zod cable schemas in `src/features/inventory/schemas.ts` describe a different UUID/PostgreSQL scaffold. They are not the NestJS cable contract and will not be reused for backend response validation.
- The root `package.json` has `typecheck`, `lint`, `test`, and `build` scripts. Its `build` script runs `prisma generate` before `next build`. The backend package has Jest unit/e2e scripts; its `lint` script includes `--fix`, so that script must not be used for a read-only lint check.

## Authentication contract

- `POST /api/v1/auth/login` is public and accepts `LoginDto` with `email` and `password`.
- On success, the NestJS response envelope's `data` contains `{ user, access_token }`. Invalid credentials return HTTP 401.
- `GET /api/v1/auth/me` requires a bearer JWT and returns safe profile fields.
- JWTs expire after one day. The backend JWT strategy extracts the token from the `Authorization: Bearer ...` header; it does not read cookies.
- Cable list and detail routes require JWT authentication. Their read routes do not require a particular role; write routes are explicitly out of scope.

### Safe frontend session approach

Use Next.js route handlers as a same-origin backend-for-frontend (BFF):

1. A login route forwards credentials to NestJS and stores the returned JWT in an HttpOnly, SameSite=Lax cookie, with Secure enabled in production and a lifetime no longer than the backend's one-day JWT.
2. The login response returns the user profile only; it must never return the JWT to browser JavaScript.
3. Cable proxy routes read the cookie server-side and add the bearer header when contacting NestJS.
4. Logout clears the cookie.

This approach is compatible with the existing backend bearer guard and does not require a NestJS authentication change. Do not send the JWT to localStorage, client-side JavaScript, or the backend as a cookie. The browser calls only same-origin Next.js routes; no direct browser-to-Nest CORS dependency is needed for this slice.

## Cable endpoints and verified response shapes

All paths below include the global `/api/v1` prefix.

### `GET /api/v1/cables`

- Authentication: JWT bearer; any authenticated role.
- Query: optional `search`; the service searches `code` and `name`, then orders by `code`.
- Data: an array of cable objects. Prisma returns cable scalar fields (`id`, `code`, `name`, `cableType`, `tubeCount`, `coreCount`, `lengthM`, `installedAt`, `createdAt`, `updatedAt`) and `ends`.
- Each end includes its scalar fields (`id`, `cableId`, `endLabel`, nullable `siteId`, nullable `closureId`) plus nullable `site` (`id`, `name`, `type`) and nullable `closure` (`id`, `code`, `name`).
- This list query does not include tubes or cores.

### `GET /api/v1/cables/:id`

- Authentication: JWT bearer; any authenticated role.
- Parameter: integer ID parsed by NestJS `ParseIntPipe`; invalid IDs are rejected.
- Data: the same cable scalar fields and endpoint relations as the list, plus `tubes`. Each tube includes its scalar fields (`id`, `cableId`, `tubeNumber`, `color`, `coreCapacity`) and `cores`; each core includes (`id`, `tubeId`, `coreNumber`, `color`, `status`).
- `cableType` is the backend enum (`AERIAL` or `UNDERGROUND`); core `status` is `FREE`, `USED`, `RESERVED`, or `DAMAGED`.

Both endpoints return the NestJS success envelope `{ statusCode, success: true, message, data }`. Errors use `{ statusCode, success: false, message, errors, timestamp }`. The frontend BFF will normalize these to the existing frontend `{ data }` success and `{ error }` error envelopes, preserving HTTP 401 and 403 as distinct failures.

## Environment configuration

Required or relevant variable **names only**:

- New Next.js server-only setting: `BACKEND_API_URL` (the NestJS API base, including `/api/v1`).
- Backend: `DATABASE_URL`, `JWT_SECRET`.
- Optional first-admin bootstrap: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`.
- Optional backend port override: `PORT`.
- `NODE_ENV` determines whether the session cookie is Secure.

At audit time the root `.env.example` exists and documents a PostgreSQL URL for the separate root Prisma scaffold; `apps/backend/.env.example`, root `.env`, and `apps/backend/.env` are absent. No `.env` contents were read. The root and backend both use the variable name `DATABASE_URL` for different database providers; do not point both applications at the same value.

The frontend and backend both default to port 3000. For local integration they need distinct ports, with the backend port reflected in `BACKEND_API_URL`. The audit-shell process had no `BACKEND_API_URL`, `JWT_SECRET`, `DATABASE_URL`, `PORT`, or `NODE_ENV` set. These are observations of that shell, not a check of any other launch environment.

## Compatibility gaps and scope boundary

- Backend cable IDs are integers; mock cable IDs are strings such as display codes. The API client will retain the integer ID and display backend `code` separately.
- Backend has no cable-level operational status, area, start/end text label, or length-in-km field. The integrated page must not invent or map these values. It will show `lengthM` only when present and use actual endpoint site/closure references.
- Search is limited to backend `code` and `name`; the page search will use only those fields.
- The cable list does not return tubes/cores; detail uses the existing integer-ID detail route.
- The frontend's separate UUID/PostgreSQL scaffold is not the operational source for this page.
- There is no backend write required for the cable page. No POST, PATCH, DELETE, schema change, migration, seed, or mock fallback is in scope.
- Other pages remain mock-driven and must continue to be clearly identified as demo data.

## Implementation plan supported by source inspection

1. Add explicit runtime-validated TypeScript/Zod contracts for the NestJS user, cable list, cable detail, endpoint, tube, and core responses.
2. Add a reusable same-origin frontend API client and a server-only NestJS proxy helper. Require `BACKEND_API_URL`; do not hardcode a host or silently fall back.
3. Add Next.js login/logout routes. Keep the JWT in an HttpOnly cookie, return only the user profile, and map backend 401 and 403 responses separately.
4. Add authenticated Next.js cable list and integer-ID detail proxy routes. Forward only supported search parameters and use `cache: "no-store"`.
5. Add a login page and replace the cable page's demo-only state/form with read-only live list/detail states, supported search, loading, empty, error, and sign-out controls. Do not fabricate absent fields or fall back to mock data.
6. Add tests for envelope/schema validation, 401/403 distinction, authenticated proxy request construction, integer detail IDs, and cable search/format behavior, using mocked fetches rather than a database.
7. Verify root typecheck, lint, tests and a production Next build. The root build script also regenerates the separate Prisma client, so inspect its existing ignored output first and use a build invocation that does not regenerate it if regeneration would overwrite existing state. Run backend compilation and its isolated unit test; do not run the backend e2e test because it initializes `AppModule` and Prisma connects to MySQL during module initialization.

## Verification boundary

No live API request has been made. The backend cannot be safely started for this phase without database configuration and would connect to MySQL during application initialization. The final report must distinguish automated local tests from actual API verification and state any missing configuration explicitly.
