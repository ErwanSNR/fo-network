# DATACORE Frontend / Backend Compatibility

## Summary

**Integration status: not integrated.** The frontend at the repository root is a mock-driven Next.js application and has no backend HTTP calls or configured API base URL. The NestJS API is now preserved under `apps/backend/`, but similarly named resources do not establish contract compatibility.

Backend routes below are under the global `/api/v1` prefix. Operational resource controllers use JWT authentication; write operations additionally apply role checks. The frontend does not currently implement a login/session flow.

## Feature compatibility matrix

| Feature | Frontend status | Backend status | Integration status |
|---|---|---|---|
| Authentication | No login page, token storage, or current-user client flow. | `POST /api/v1/auth/login`; `GET /api/v1/auth/me`. JWT and role guards are used by protected resource controllers. | **Not integrated.** No frontend auth contract or session strategy exists. |
| Dashboard | Summary cards and activity are derived from mock cable/core data. | No dashboard-summary endpoint. | **Not integrated.** A resource endpoint is not a summary contract. |
| Cable inventory | Mock `CableRecord` and core records use string IDs and frontend display/status fields. | `GET/POST /api/v1/cables`, `GET/PATCH/DELETE /api/v1/cables/:id`, `PATCH /api/v1/cables/cores/:coreId/status`. Backend IDs are integer auto-increments and DTOs/schema have different fields and relationships. | **Not integrated.** Requires explicit field and identifier mapping. |
| Closures | Mock `ClosureRecord` uses a string ID and `cableIds`. | `GET/POST /api/v1/closures`, `GET/PATCH/DELETE /api/v1/closures/:id`; backend uses integer IDs and closure/site/cable-end relations. | **Not integrated.** Cable presence must not be treated as a splice. |
| Clients | Mock client records use string IDs, display/location/service fields, and frontend status labels. | `GET/POST /api/v1/clients`, `GET/PATCH/DELETE /api/v1/clients/:id`; backend uses integer IDs, a required `siteId`, and a different field/status model. | **Not integrated.** Site, status, and identifier mappings are unresolved. |
| Connections / splices | Mock explicit core-connection records use string endpoint IDs and verification status. | `/api/v1/splices` supports list/detail/create/update/delete, CSV import, and `/api/v1/splices/closure/:closureId/cores`. Backend `Splice` joins integer core IDs and stores splice-specific fields. | **Not integrated.** The data models and connection semantics are not interchangeable. |
| Topology | Schematic mock graph; no API request. | No topology endpoint. | **Not integrated.** No backend graph contract exists. |
| Tracing | One explicit demonstration path; incomplete/unsupported paths remain mock behavior. | No trace/traversal endpoint. Splice and closure queries do not constitute a tracing API. | **Not integrated.** Do not infer connectivity from matching core numbers. |
| Settings | Local demonstration UI; no backend request. | No settings endpoint identified for this UI. | **Not integrated.** |

## Contract mismatches to resolve

- **Identifiers:** frontend domain types use strings/UUID-shaped values; backend Prisma models use integer auto-increment identifiers. No mapping layer exists.
- **Fields and statuses:** frontend operational, allocation, and verification labels do not map directly to backend `CoreStatus`, `CableType`, `SpliceType`, or string status fields.
- **Relationships:** frontend records present cable/closure/client/core associations differently from backend `CableEnd`, `Tube`, `Core`, `Splice`, and `Circuit` relations.
- **Response shapes:** backend controllers use shared response transformation and Nest DTOs; the frontend currently does not consume these envelopes.
- **Pagination/errors:** no frontend request implementation is connected to backend pagination, validation, or error behavior.
- **Authorization:** backend API resources are protected, but frontend token acquisition, storage, renewal, and logout are not defined.
- **Operational semantics:** cable segmentation, closure presence, branching, pass-through, client-to-core paths, evidence, and trace eligibility require domain-owner validation.

## Readiness boundary

Verified from source: endpoint decorators, global `/api/v1` prefix, backend DTO/model definitions, frontend mock types, and absence of frontend API calls. Not verified: live endpoint behavior, response payloads against a running database, authentication in a browser, or operational correctness.

Recommended integration order, after contracts are approved: authentication/current user; sites; cables; clients; closures; splices/connections; dashboard summaries; topology; manual tracing. Verify each endpoint and its responses before replacing that feature's mock data. Do not implement a tracing algorithm or infer physical connectivity without explicit operational approval.
