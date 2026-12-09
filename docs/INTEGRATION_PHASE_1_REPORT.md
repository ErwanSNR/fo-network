# DATACORE Integration Phase 1 Report

## Executive summary

Phase 1 delivers a same-origin, authenticated, read-only Cable Inventory integration between the Next.js frontend and the NestJS API. The browser does not receive or persist the backend JWT. The cable page now uses validated backend records and has loading, empty, retryable error, detail, search, and sign-out states. No cable write operations or mock fallback were added.

The implementation was verified with frontend automated checks and backend build/unit checks. **No live API request was made**: the API URL and backend runtime/database configuration were not available in the verification environment, and the backend was not started.

## Implemented

- **Authentication/session:** Next.js login and logout route handlers proxy the backend login flow. The JWT is stored in a server-set HttpOnly, SameSite=Lax cookie with a one-day lifetime and `Secure` in production. Only the user profile is returned to browser code.
- **Reusable API transport:** Typed same-origin browser client and server-only backend proxy helper. The backend base URL comes from `BACKEND_API_URL`; there is no hardcoded host or mock-data fallback. Nest success/error envelopes are validated and normalized, and 401 and 403 remain distinct.
- **Cable Inventory:** `/cables` now fetches the authenticated backend list and integer-ID details, supports backend `code`/`name` search, and displays only fields supplied by the backend. It does not expose create, edit, or delete actions.
- **Session/API routes:** Added Next route handlers for login, logout, cable list, and cable detail. Cable requests are uncached and forward the JWT server-side as a bearer token.
- **Documentation/tests:** Added the Phase 0 findings in [INTEGRATION_PHASE_1_AUDIT.md](./INTEGRATION_PHASE_1_AUDIT.md) and focused contract, transport, auth, and cable presentation tests.
- **Build compatibility:** Removed `force-dynamic` route-segment declarations from both cable handlers. Under the existing `cacheComponents` configuration, those declarations are incompatible; the handlers use request-bound cookies/query inputs and Next builds them as dynamic routes without those flags.

## Automated verification

| Check | Result | Notes |
|---|---|---|
| Frontend typecheck (`npm run typecheck`) | **Passed** | `tsc --noEmit` |
| Frontend lint (`eslint src tests next.config.ts`) | **Passed** | Scoped to frontend source/tests and Next config |
| Root lint (`npm run lint`) | **Failed, generated-output issue** | ESLint scanned `apps/backend/dist` and reported 195 `require()`-style import violations in compiled JavaScript. No generated files or lint configuration were changed to suppress this. |
| Frontend tests (`npm test`) | **Passed: 24 tests** | Includes API contract validation, 401/403 handling, bearer forwarding, cookie/JWT non-disclosure, and UI model cases |
| Frontend production build (`next build`) | **Passed** | Run directly rather than `npm run build`; the package script also runs root `prisma generate`, which was intentionally avoided |
| Backend build | **Passed** | Prisma client was generated locally using a non-routable placeholder URL; no database was contacted |
| Backend unit tests | **Passed: 1 test** | E2E tests were not run because they initialize Prisma and connect to MySQL |

No lint auto-fix command was run. The root lint failure is not a frontend-source lint failure; a future repository-level cleanup could exclude generated backend output from ESLint.

## Runtime configuration and actual API verification

- `BACKEND_API_URL` is required by the Next server and must point to the backend API base including `/api/v1`. It was absent from the audit shell.
- The backend requires `DATABASE_URL` and `JWT_SECRET`; they were absent from the audit shell. The backend example environment file was not present during the Phase 0 audit.
- Root and backend use `DATABASE_URL` for different database providers. They must not be pointed at the same value without an explicit decision.
- Frontend and backend both default to port 3000. Local use requires distinct ports, with the backend port reflected in `BACKEND_API_URL`.
- Environment values were not printed, and `.env` files were not inspected.
- **Actual API requests: Not verified.** No server was started and no database or live service was contacted. Automated tests use mocked fetch responses and do not establish runtime connectivity, credentials, or live payload correctness.

## Data contract and limits

- Backend cable IDs remain integers. Cable code is a separate display field.
- List data comes from `GET /api/v1/cables`; nested tubes and cores come from `GET /api/v1/cables/:id`.
- Search is limited to backend-supported `code` and `name`.
- The page displays backend cable type, core/tube counts, endpoints, recorded length in meters, installation date, and detail tube/core status where returned.
- Area, cable-level operational status, and frontend display labels with no backend equivalent are omitted rather than fabricated.
- Search results and cable details are read-only. API failures are surfaced and never replaced with mock records.
- Other pages remain demo/mock-driven and are not represented as integrated or persisted.

## Files changed for this integration

The implementation files are:

- `src/lib/api/backend-contract.ts`
- `src/lib/api/backend-server.ts`
- `src/lib/api/client.ts`
- `src/lib/api/errors.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/cables/route.ts`
- `src/app/api/cables/[id]/route.ts`
- `src/app/login/page.tsx`
- `src/app/cables/page.tsx`
- `src/features/inventory/cable-inventory-live.tsx`
- `src/features/inventory/cable-inventory-model.ts`
- `src/components/app-shell.tsx`
- `src/app/globals.css`
- `tests/api/cable-integration.test.ts`
- `tests/ui/cable-inventory-model.test.ts`
- `package.json`
- `docs/INTEGRATION_PHASE_1_AUDIT.md`
- `docs/INTEGRATION_PHASE_1_REPORT.md`

No backend source, schema, or migration changes were made for this integration. The repository already contained unrelated tracked modifications, deletions, and untracked files; they were preserved. Dependency installation populated ignored backend `node_modules`, and build/test commands produced local generated output.

## Remaining work

1. Configure `BACKEND_API_URL` and the backend's required runtime settings through the project's approved secret/configuration process.
2. Obtain authorization and a safe database/runtime setup before starting the Nest application; do not use production credentials for local verification.
3. Perform an explicitly authorized end-to-end login, list, search, and detail check against a safe backend instance.
4. Decide how repository-level lint should exclude generated backend output before relying on `npm run lint` as a whole-workspace check.
5. Keep client, closure, splice, topology, tracing, dashboard, and settings integration out of scope until their API contracts and domain rules are agreed.
