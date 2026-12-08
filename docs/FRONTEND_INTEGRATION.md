# FO Network Frontend Integration

This reference reflects the controllers and DTOs currently in `src/`. The API surface may change while the current source edits are reviewed.

## Base URL and authentication

- Local base URL: `http://localhost:3000/api/v1`
- The port defaults to `3000` and can be changed with `PORT`.
- Swagger UI: `http://localhost:3000/api/docs`
- Send JSON requests with `Content-Type: application/json`.
- Resource routes require `Authorization: Bearer <access_token>`. `POST /auth/login` and the root greeting endpoint are public.
- Roles are `ADMIN`, `EDITOR`, and `VIEWER`. Every `/users` endpoint requires a valid bearer JWT and the `ADMIN` role, including `GET /users`. The `/sites`, `/clients`, `/closures`, `/cables`, and `/splices` endpoints require a valid bearer JWT to read; their write operations (`POST`, `PATCH`, and `DELETE`) are limited to `ADMIN` and `EDITOR`.
- CORS is currently enabled without an origin allow-list. Production deployment should restrict allowed origins to the deployed frontend origin.

Example:

```http
Authorization: Bearer eyJ...
```

## Response conventions

Successful requests are wrapped as:

```json
{
  "statusCode": 200,
  "success": true,
  "message": "Permintaan berhasil diproses",
  "data": {}
}
```

The endpoint-specific success message may differ. `data` contains the returned object, list, or operation result. Most resources use camelCase field names, and included relations vary by endpoint. Splice responses use a custom projection with normalized core and cable details; `/splices/closure/:closureId/cores` returns a custom closure/cables/tubes/cores structure rather than raw Prisma model objects. Date fields are JSON date-time strings.

Errors are wrapped as:

```json
{
  "statusCode": 400,
  "success": false,
  "message": "Validasi input gagal",
  "errors": ["name must be a string"],
  "timestamp": "2026-12-08T00:00:00.000Z"
}
```

`errors` is normally `null`, a validation message array, or endpoint-specific structured details (such as CSV import row errors). Common statuses include `400` for invalid input or database constraint failures, `401` for missing/invalid authentication, `403` for insufficient role, and `404` for missing resources.

Global validation transforms input values and removes properties not declared by the DTO (`whitelist` and `transform` are enabled). Resource lists currently have no pagination parameters.

## Implemented endpoints

All paths below are relative to `/api/v1`.

### Root

| Method and path | Auth | Parameters/body | Result |
| --- | --- | --- | --- |
| `GET /` | Public | None | `data` is the greeting string `"Hello World!"`. |

### Authentication

| Method and path | Auth | Parameters/body | Result |
| --- | --- | --- | --- |
| `POST /auth/login` | Public | JSON body: `email` (valid email), `password` (non-empty string). | `data` contains `user: { id, name, email, role }` and `access_token`. |
| `GET /auth/me` | Bearer JWT | None | `data` contains the authenticated user's `id`, `name`, `email`, `role`, and `createdAt`. |

Login example:

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "email": "admin@example.test",
  "password": "your-password"
}
```

Use the returned `data.access_token` as the bearer token for subsequent calls.

### Users (ADMIN only)

| Method and path | Parameters/body | Result |
| --- | --- | --- |
| `GET /users` | None | `data` is a list of users, excluding password hashes. |
| `POST /users` | JSON body: required `name`, `email`, `password` (minimum 6 characters), `role` (`ADMIN`, `EDITOR`, or `VIEWER`). | `data` is the created user without a password hash. |
| `DELETE /users/:id` | Integer path parameter `id`. | `data` is `{ "id": number }`. |

### Sites

All routes require authentication. `POST`, `PATCH`, and `DELETE` require `ADMIN` or `EDITOR`.

| Method and path | Parameters/body | Result |
| --- | --- | --- |
| `GET /sites` | Optional query: `search` (name substring), `type` (`POP`, `ODC`, `ODP`, `BUILDING`, `OTHER`). | Site list with client and closure counts. |
| `GET /sites/:id` | Integer path parameter `id`. | Site details including clients, closure summaries, and cable-end summaries. |
| `POST /sites` | Required `name`; optional `type`, `address`, `latitude` (-90 to 90), `longitude` (-180 to 180). | Created site. |
| `PATCH /sites/:id` | Integer `id`; any subset of the create-site fields. | Updated site. |
| `DELETE /sites/:id` | Integer path parameter `id`. | `{ "id": number }`. |

### Clients

All routes require authentication. `POST`, `PATCH`, and `DELETE` require `ADMIN` or `EDITOR`.

| Method and path | Parameters/body | Result |
| --- | --- | --- |
| `GET /clients` | Optional query: `siteId` (integer), `search` (name substring). | Client list including a site summary. |
| `GET /clients/:id` | Integer path parameter `id`. | Client details including site and circuits. |
| `POST /clients` | Required `siteId` (integer) and `name`; optional `status`. | Created client. |
| `PATCH /clients/:id` | Integer `id`; any subset of `siteId`, `name`, `status`. | Updated client. |
| `DELETE /clients/:id` | Integer path parameter `id`. | `{ "id": number }`. |

### Closures

All routes require authentication. `POST`, `PATCH`, and `DELETE` require `ADMIN` or `EDITOR`.

| Method and path | Parameters/body | Result |
| --- | --- | --- |
| `GET /closures` | Optional query: `search` (matches code or name). | Closure list with site summary and splice/cable-end counts. |
| `GET /closures/:id` | Integer path parameter `id`. | Closure details including site and cable-end summaries. |
| `POST /closures` | Required `code`, `name`; optional `siteId` (integer), `closureType`, `latitude` (-90 to 90), `longitude` (-180 to 180), `locationNote`. | Created closure. |
| `PATCH /closures/:id` | Integer `id`; any subset of create-closure fields. | Updated closure. |
| `DELETE /closures/:id` | Integer path parameter `id`. | `{ "id": number }`. |

### Cables and cores

All routes require authentication. `POST`, `PATCH`, and `DELETE` require `ADMIN` or `EDITOR`.

| Method and path | Parameters/body | Result |
| --- | --- | --- |
| `GET /cables` | Optional query: `search` (matches code or name). | Cable list including ends and their site/closure summaries. |
| `GET /cables/:id` | Integer path parameter `id`. | Cable details including ends, tubes, and cores. |
| `POST /cables` | Required `code`, `name`, `tubeCount` (1–48), `coresPerTube` (1–24), `endA`, `endB`; optional `cableType` (`AERIAL`, `UNDERGROUND`), `lengthM` (non-negative integer), `installedAt` (date-time). Each end must contain exactly one of `siteId` or `closureId`. | Created cable, ends, tubes, and cores. |
| `PATCH /cables/:id` | Integer `id`; optional `code`, `name`, `cableType`, `lengthM`, `installedAt`, `endA`, `endB`. `tubeCount` and `coresPerTube` cannot be changed. | Updated cable details. |
| `PATCH /cables/cores/:coreId/status` | Integer path parameter `coreId`; JSON body `{ "status": "FREE" }`, where status is `FREE`, `USED`, `RESERVED`, or `DAMAGED`. | Updated core. |
| `DELETE /cables/:id` | Integer path parameter `id`. | `{ "id": number }`. |

Example cable body:

```json
{
  "code": "KBL-001",
  "name": "POP to closure",
  "cableType": "UNDERGROUND",
  "tubeCount": 2,
  "coresPerTube": 12,
  "endA": { "siteId": 1 },
  "endB": { "closureId": 1 }
}
```

### Splices

All routes require authentication. `POST`, `PATCH`, `DELETE`, and CSV import require `ADMIN` or `EDITOR`.

| Method and path | Parameters/body | Result |
| --- | --- | --- |
| `GET /splices` | Optional query: `closureId` and `coreId` (integers). | Splice list with closure and normalized core/cable details. |
| `GET /splices/closure/:closureId/cores` | Integer path parameter `closureId`. | Closure and attached cable/tube/core data; each core includes `spliceId` or `null`. |
| `GET /splices/:id` | Integer path parameter `id`. | Splice with closure and normalized core/cable details. |
| `POST /splices` | Required integer `closureId`, `coreAId`, `coreBId`; optional `spliceType` (`FUSION`, `MECHANICAL`), non-negative `lossDb`, `trayNo` (integer >= 1), `splicedAt` (date-time), `note`. | Created splice with normalized core details. |
| `PATCH /splices/:id` | Integer `id`; optional `spliceType`, `lossDb`, `trayNo`, `splicedAt`, `note`. Closure and core IDs cannot be changed. | Updated splice. |
| `DELETE /splices/:id` | Integer path parameter `id`. | `{ "id": number }`. |
| `POST /splices/import` | Multipart form field `file` (CSV, max 2 MiB); optional query `dryRun=true`. | Dry run: `{ "dryRun": true, "totalRows": number, "validRows": number }`; import: `{ "dryRun": false, "imported": number }`. |

CSV import requires these headers (case-insensitive, whitespace-trimmed): `closure_code`, `cable_a`, `tube_a`, `core_a`, `cable_b`, `tube_b`, `core_b`. Optional headers: `splice_type`, `loss_db`, `tray_no`, `note`. Comma and semicolon delimiters are accepted. At most 2,000 data rows are accepted. Validation errors reject the import without saving any rows; up to 100 row errors are returned.

## Frontend integration example

```ts
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';

const response = await fetch(`${apiBaseUrl}/sites?type=POP`, {
  headers: {
    Authorization: `Bearer ${accessToken}`,
  },
});

const payload = await response.json();
if (!response.ok || !payload.success) {
  throw new Error(payload.message);
}

const sites = payload.data;
```

Configure `VITE_API_BASE_URL` (or the equivalent for the frontend framework) to the deployed backend URL plus `/api/v1`. Do not put backend secrets such as `JWT_SECRET` or database credentials in frontend environment variables.

## Current API boundaries

Although `Circuit` and `AuditLog` models exist in the Prisma schema, no corresponding HTTP controllers/routes are currently implemented. Do not build frontend calls for them unless routes are added and verified. No pagination or refresh-token endpoint is implemented.
