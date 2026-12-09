# Stage 2C Backend Foundation Plan

**Status:** Planning only. This document proposes a backend/API structure; it does not implement routes, services, database operations, migrations, or network tracing. The Prisma model remains provisional, and no configured database is assumed.

## 1. Existing architecture

- The project uses the Next.js App Router under `src/app`. The current app contains only the landing page, layout, styles, and favicon. There are no API route handlers or established API conventions to preserve.
- `src/lib/db/prisma.ts` creates a Prisma Client using `PrismaPg` and the generated client. It reuses a global client during development and throws explicitly if `DATABASE_URL` is unset. The generated client is under `src/generated/prisma`.
- Prisma 7 reads the PostgreSQL URL through `prisma7.config.ts`. The workspace has no configured local database; route handlers must not initialize database access until configuration is intentionally provided.
- Feature directories currently contain Zod schemas only: `inventory`, `closures`, `connections`, and `clients`. No service, repository, authorization, error-response, or pagination convention has been implemented.
- Existing schemas validate create/update body shapes, UUID syntax, non-empty trimmed text, positive integer `fiberCapacity`, and offset-qualified ISO datetime strings. They do not validate URL query parameters, route parameters, database reference existence, uniqueness, endpoint counts/duplicates, or client interval ordering. The `strict()` objects reject unknown body fields.
- The Stage 2B schema review identifies unresolved endpoint cardinality/direction, pass-through, identifier scope, history, status vocabulary, and client-path semantics. These remain approval dependencies, not API facts.

## 2. Proposed API structure

Use versioned App Router handlers under `src/app/api/v1/`. Keep route handlers thin: parse path/query/body, invoke a feature service, translate its result to the common response format, and avoid embedding domain logic in the handler.

```text
src/
  app/api/v1/
    cables/route.ts
    cables/[cableId]/route.ts
    tubes/route.ts
    tubes/[tubeId]/route.ts
    cores/route.ts
    cores/[coreId]/route.ts
    closures/route.ts
    closures/[closureId]/route.ts
    closure-cables/route.ts
    closure-cables/[closureCableId]/route.ts
    splice-connections/route.ts
    splice-connections/[connectionId]/route.ts
    connection-endpoints/route.ts
    connection-endpoints/[endpointId]/route.ts
    clients/route.ts
    clients/[clientId]/route.ts
    client-connections/route.ts
    client-connections/[clientConnectionId]/route.ts
  features/
    inventory/       schemas.ts, services.ts (proposed)
    closures/        schemas.ts, services.ts (proposed)
    connections/     schemas.ts, services.ts (proposed)
    clients/         schemas.ts, services.ts (proposed)
  lib/
    api/              responses.ts, errors.ts, pagination.ts (proposed shared HTTP helpers)
    db/prisma.ts      existing Prisma Client setup
```

The top-level collection/item paths are the canonical routes for all nine resources. Parent IDs are submitted in create bodies and can filter lists; this avoids maintaining duplicate write implementations for nested aliases. Nested collection routes may be added later for usability, delegating to the same service rather than duplicating behavior.

All handlers that use Prisma should explicitly run in the Node.js runtime, not the Edge runtime. Add authentication and authorization before enabling internal inventory or client-data mutations; the current project has no such policy.

## 3. Proposed operations by resource

| Resource / collection | Create | List | Detail | Update | Delete/archive |
|---|---|---|---|---|---|
| Cables: `/cables` | `POST` with cable create schema. | `GET`; filter by confirmed identifier/type fields. | `GET /cables/{cableId}`. | `PATCH` with update schema. | Defer until lifecycle approval. |
| Tubes: `/tubes` | `POST` with required `cableId`. | `GET`; filter by `cableId`. | `GET /tubes/{tubeId}`. | `PATCH`; parent reassignment should be permitted only if approved. | Defer; restrictive FK may block referenced deletion. |
| Cores: `/cores` | `POST` with required `tubeId`. | `GET`; filter by `tubeId`, optionally parent cable and approved status values. | `GET /cores/{coreId}`. | `PATCH`; allocation and operational fields remain independent. | Defer; references may prevent deletion. |
| Closures: `/closures` | `POST` with closure create schema. | `GET`; filter/search using confirmed identifier/location rules. | `GET /closures/{closureId}`. | `PATCH` with update schema. | Defer until archive/delete policy is approved. |
| ClosureCable: `/closure-cables` | `POST` with `closureId`, `cableId`, and optional placement fields. | `GET`; filter by either FK. | `GET /closure-cables/{closureCableId}`. | `PATCH` placement fields and FKs if reassignment is approved. | Defer; a presence row is not a connection. |
| SpliceConnection: `/splice-connections` | `POST` with event/condition fields. | `GET`; filter by closure and approved condition/state fields. | `GET /splice-connections/{connectionId}`, optionally including endpoints. | `PATCH` only after defining edit/history rules. | Defer; do not erase connection history implicitly. |
| ConnectionEndpoint: `/connection-endpoints` | `POST` with event and core IDs. | `GET`; filter by event or core. | `GET /connection-endpoints/{endpointId}`. | `PATCH` endpoint membership/role only if correction semantics are approved. | Defer; edits/deletes change event meaning. |
| Clients: `/clients` | `POST` with client create schema. | `GET`; search only in the confirmed identifier scope. | `GET /clients/{clientId}`. | `PATCH` with update schema. | Defer pending client data-retention policy. |
| ClientConnection: `/client-connections` | `POST` with client/core association and optional validity/evidence fields. | `GET`; filter by client, core, validity, and approved verification state. | `GET /client-connections/{clientConnectionId}`. | `PATCH` only after interval/history rules are defined. | Defer; archival may be preferable to deletion. |

Collection responses should not eagerly include unbounded child graphs. Detail expansions, if supported, should be explicit and depth-limited. None of these operations should claim that a core is connected end-to-end or that a client is connected.

### Delete/archive policy

The current schema has no archive field or approved hard-delete workflow. Therefore, the initial API plan should not expose destructive `DELETE` behavior until that policy is approved. If hard deletion is later approved, permit it only under explicit lifecycle rules and map restrictive-FK failures to a conflict. If archiving is selected, first add an approved archive representation and define whether archived data remains visible to history and future trace operations. Do not implement archival by silently overloading operational or verification status.

## 4. Request validation

Use the existing model create/update schemas for JSON bodies, and add request-specific Zod schemas before implementing routes:

- Parse route IDs with `uuidSchema`; malformed IDs are client errors, not database lookups.
- Define per-collection query schemas for `limit`, cursor, filters, and supported sort fields. Reject unknown query parameters where practical.
- Parse query-string integers explicitly; query values arrive as strings and should not rely on implicit coercion with unexpected formats.
- Keep each resource schema strict and expose only writable fields. Never accept IDs, timestamps, or relation expansions that are server-managed unless a use case is approved.
- Ensure update requests are non-empty. Current `.partial()` update forms can accept `{}`.
- Enforce `validFrom`/`validTo` ordering only after operations approves interval semantics. The current schemas validate timestamp syntax only.
- Validate nested path/body consistency if nested routes are later introduced (for example, a body `cableId` must match the path cable ID).
- Check referenced record existence in the service for a clear response, while retaining database FKs as the final integrity guard against races.
- Do not impose status enums, identifier uniqueness, endpoint minimums, or branch cardinality before operations confirms them.

`strict()` on current body schemas is useful: unknown attributes are rejected rather than silently ignored. Keep Zod issues mapped to a stable, sanitized error shape.

## 5. Response and error contract

Use one JSON envelope for all successful JSON responses:

```json
{
  "data": {}
}
```

For collections, include pagination metadata:

```json
{
  "data": [],
  "meta": {
    "limit": 25,
    "nextCursor": null,
    "hasMore": false
  }
}
```

Use one error envelope; never expose raw Prisma messages, SQL, stack traces, or connection strings:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": [],
    "requestId": "..."
  }
}
```

`details` should be omitted when not useful and should contain safe field-level validation information, not database internals. Generate or propagate a request ID for server-side diagnostics; log unexpected failures with that ID without logging secrets or unnecessary client data.

Proposed HTTP mapping:

| HTTP status | Use |
|---|---|
| `200` | Successful detail read or update. |
| `201` | Successful create; include a `Location` header for the new resource. |
| `204` | Successful deletion only if deletion is approved and no response body is returned. |
| `400` | Malformed path/query/body or Zod validation failure. |
| `401` / `403` | Unauthenticated / unauthorized once an access-control policy exists. |
| `404` | Requested resource or referenced parent does not exist. |
| `409` | Restrictive-FK deletion conflict or an approved uniqueness/state conflict. |
| `500` | Unexpected server failure, with a generic client message. |
| `503` | Database unavailable or not ready for a configured operation; do not return success-shaped fallback data. |

Keep error codes stable even if internal Prisma error handling changes. A Prisma error should be translated according to operation context: a missing referenced row on create is a reference-not-found response; a delete blocked by dependent records is a resource-in-use conflict. Raw `P2003` alone does not explain the user-level cause. Map unique-constraint errors to conflict only for constraints that are actually approved and present.

## 6. Pagination, filtering, and search

Never return an unbounded collection. Recommended initial policy, subject to API owner approval:

- Cursor pagination with a default page size of 25 and a maximum of 100.
- Stable ordering by a unique tie-breaker (for example `createdAt` plus `id`); only allow documented sort fields and directions.
- Return `nextCursor` and `hasMore`; avoid mandatory total counts on every request.
- Use exact filters for foreign keys and status fields. Add text search only after deciding case sensitivity, normalization, and identifier scope.
- Keep filters resource-specific and whitelist them. Do not accept arbitrary Prisma `where`, `orderBy`, or relation expansions from clients.

Candidate filters include `cableId` on tubes, `tubeId` on cores, `closureId`/`cableId` on closure presence, `closureId` and approved state/type fields on connection events, event/core IDs on endpoints, and client/core/validity filters on client associations. Identifier search for cable, closure, or client requires confirmed authoritative sources and scopes. New indexes should follow measured query needs and approved uniqueness semantics; the existing schema currently indexes foreign keys, not all identifier fields.

## 7. Foreign-key and database error handling

1. Validate UUID syntax before database access.
2. Resolve referenced rows in the feature service when needed to provide clear, field-specific errors.
3. Rely on database foreign keys for final integrity, including concurrent deletion races between pre-check and write.
4. Translate a syntactically valid but nonexistent referenced object to a stable `404 REFERENCE_NOT_FOUND`; use the same policy for all resource types. Reserve `400 VALIDATION_ERROR` for malformed IDs or request shapes.
5. Translate a restrictive deletion failure to `409 RESOURCE_IN_USE`, with a safe explanation that dependent records exist.
6. Handle a missing target during update/delete as `404 NOT_FOUND`.
7. Treat unique conflicts as `409 CONFLICT` only after corresponding uniqueness rules are approved.
8. Treat unavailable database configuration/connectivity as an explicit service failure; do not return fabricated empty lists or success-shaped defaults.

Because Prisma client construction currently throws when `DATABASE_URL` is absent, any route/service that imports it must run only in a configured environment. Do not catch that configuration error broadly and misreport it as an ordinary validation failure.

## 8. Transaction boundaries

Single-row create/update operations are atomic at the database statement level and generally do not need an explicit multi-operation transaction. Use a Prisma transaction when one API action changes multiple related rows that must succeed or fail together:

- Creating a connection event together with its complete endpoint set, if a compound event-create request is approved.
- Updating an event and its endpoint set together, if edit semantics permit this and history is preserved as required.
- Creating a parent with nested children or performing an approved multi-row import.
- Writing a record and its required audit/history entry in one operation, if an audit model is approved.
- Any multi-row archive/reassignment operation approved by the lifecycle policy.

Do not delete and recreate endpoint sets merely as a convenience if that would erase history or alter event identity. Parent-existence pre-checks alone are not a substitute for FK constraints or transactions. Define transaction scope around the confirmed business operation, not around every list/read.

## 9. Avoiding unverified connectivity claims

- A `ClosureCable` response reports physical presence only.
- A `ConnectionEndpoint` response reports event membership only. It does not by itself prove a valid pair, branch, direction, current state, or verified connection.
- A `ClientConnection` response reports a recorded client/core association only. It does not prove a complete network path.
- Do not expose a computed `isConnected` property or name an endpoint lookup “trace” until the tracing rules have been designed and approved.
- Return explicit recorded fields such as condition and verification status without converting null, unknown, or free-form values to “verified,” “active,” or “connected.”
- Keep the API for CRUD separate from any later tracing API. The latter must use approved endpoint cardinality, pass-through semantics, current/history rules, and verification eligibility.

## 10. Unresolved decisions

- Authentication, authorization roles, technician attribution, and audit retention.
- Whether API versioning and the `/api/v1` prefix are approved for this internal application.
- Identifier sources, search behavior, uniqueness scopes, and pagination/sort requirements.
- Connection endpoint duplicate policy, cardinality, direction, branch representation, and whether event/endpoint changes are editable or append-only.
- Whether a connection event may lack a closure and how unknown location differs from not applicable.
- ClientConnection interval semantics, overlap policy, and client-side termination evidence.
- Delete versus archive behavior for each resource; no archive fields currently exist.
- Status/condition vocabularies and which values are writable or traversable.
- Error status policy for invalid references and database availability.
- Database provisioning, credentials, migration generation, and review/approval. No database is assumed available.

## 11. Implementation prerequisites and recommended sequence

1. Obtain operational approval for the schema-review items that affect writes, history, and connectivity; preserve unresolved decisions as explicit non-features.
2. Decide authentication/authorization, technician identity, and audit requirements before enabling internal write endpoints.
3. Configure an authorized development PostgreSQL database through the secure local environment; review and apply an approved migration only in development.
4. Approve API versioning, response/error contracts, pagination bounds, and lifecycle policy.
5. Add route/query validation schemas and focused tests for request parsing, reference errors, and interval validation once semantics are settled.
6. Implement one ordinary inventory resource first, then association resources, with route handlers delegating to feature services.
7. Add transaction handling only for approved multi-row operations; test restrictive-FK behavior against development PostgreSQL.
8. Keep network tracing and topology explicitly out of this backend-foundation stage.

## Completion report

- **Existing architecture:** Next.js App Router with no API handlers; Prisma 7 PostgreSQL adapter singleton; feature-owned Zod body schemas; no service, API response/error, auth, pagination, or repository conventions.
- **Proposed API structure:** Versioned `/api/v1` collection/item routes for all nine models, thin route handlers, feature services, and small shared HTTP helpers.
- **Proposed operations:** Create/list/detail/update for each resource; delete/archive is gated on an approved lifecycle policy and is not currently supported by the schema.
- **Unresolved decisions:** Access control, identifier/search rules, endpoint and branch semantics, history, temporal intervals, statuses, error mapping, and lifecycle/database readiness.
- **Implementation prerequisites:** Operational and security approvals, an authorized configured development database with approved migration, and agreed API contracts. No code or schema changes were made as part of this plan.
