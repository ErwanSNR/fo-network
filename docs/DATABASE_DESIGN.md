# Stage 2B Provisional Database Design

**Status: implemented provisionally; not approved as the final operational model.** The Prisma schema and Zod input schemas represent the current proposal only. No database was configured or contacted, no migration has been applied, and no network records have been created.

## Confirmed domain rules

- A cable contains multiple tubes, and a tube contains multiple individual cores.
- Core-to-core connectivity must be explicit and refer to actual core identities. Matching labels never create a connection.
- A closure may contain multiple cables. Physical cable presence does not imply a splice, pass-through, or branch.
- Splicing, pass-through, and branching are distinct conditions.
- A client may potentially use multiple cores; do not enforce one-to-one.
- Core allocation, operational condition, and connection verification are separate concepts.
- Physical cable placement and logical core connectivity are not interchangeable.
- A client is connected only when the recorded path supports that conclusion.

These are domain requirements, not approval of every table, field, cardinality, status vocabulary, or history policy below.

## Implemented provisional entities

| Model | Implemented purpose | Provisional constraints and limitations |
|---|---|---|
| `Cable` | Physical cable inventory. | Surrogate UUID only; identifiers and capacity are optional. No natural-key uniqueness. |
| `Tube` | Tube within a cable. | Required `cableId` FK; labels are optional and non-unique. |
| `Core` | Individual core within a tube. | Required `tubeId` FK; allocation and operational status are independent optional strings. |
| `Closure` | Physical closure inventory. | Identifier and descriptive location fields are optional and non-unique. |
| `ClosureCable` | Physical cable presence/placement at a closure. | Required closure and cable FKs; placement details are optional. It does not assert connectivity. |
| `SpliceConnection` | Provisional record for an explicitly documented connection condition. | Name may not fit pass-through; condition is a required free-form string. Closure and status/evidence fields are optional. |
| `ConnectionEndpoint` | Associates a connection record with participating core records. | Each row has one required connection and one required core. Endpoint count, roles, direction, and branch semantics are not enforced. |
| `Client` | Client endpoint inventory. | Identifier and display name are optional and non-unique. |
| `ClientConnection` | Records a client/core endpoint association. | Required client and core FKs; not proof of a complete path. No one-to-one restriction. |

Every model has a UUID primary key and system `createdAt`/`updatedAt` timestamps. Foreign keys use restrictive deletion and update behavior. Foreign-key indexes are included; no natural-key, pair, or endpoint uniqueness constraints have been added. Status and condition values remain strings rather than enums until operations confirms their vocabularies.

## Connection and state representation

- A core participant is recorded through `ConnectionEndpoint` pointing to an actual `Core`; matching core labels and closure co-location have no connectivity effect.
- `ClosureCable` records physical presence only.
- `SpliceConnection.condition` is free text and required, but the model does not yet define the operational meaning or enforce distinct approved values for splicing, pass-through, and branching.
- `SpliceConnection.operationalStatus` and `verificationStatus` are separate optional fields. `Core.allocationStatus` and `Core.operationalStatus` are separate optional fields. `ClientConnection.verificationStatus` is also distinct.
- `ClientConnection` records a single client/core association. It does not prove continuity from that core through the network to the client.
- The database does not enforce a minimum endpoint count, event direction, status consistency, status history, or time-range consistency. These decisions require operations approval.

## Validation boundary

Feature-owned Zod schemas are in `src/features/{inventory,closures,connections,clients}/schemas.ts`; shared primitive validation is in `src/schemas/primitives.ts`. They validate UUID references, non-empty trimmed free-form text where supplied, positive integer cable capacity, and timezone-qualified ISO timestamps. They deliberately do not define allowed status/condition values, natural-key uniqueness, endpoint counts, or connectivity rules. A valid input shape does not establish that referenced database records exist; foreign keys enforce that only when persisted.

## Migration and database status

The Prisma datasource is PostgreSQL and Prisma 7 reads `DATABASE_URL` from `prisma7.config.ts`. This workspace has no configured local database credentials. Prisma schema validation, client generation, and offline SQL generation do not apply a migration or require connecting to a database. Any generated SQL is an unapplied provisional baseline and must be reviewed before use. Do not apply it to production.

Before a development database operation:

1. Obtain an authorized local PostgreSQL development database and its connection details through the approved secure channel.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` locally; do not commit or share the credentials.
3. Generate the client with `npm run db:generate`.
4. Review the provisional SQL and obtain approval before applying it to the development database.

## Decisions still requiring validation

1. Cable identity, segment boundaries, repeated closure entries, and placement uniqueness.
2. Tube/core labels and any parent-scoped uniqueness.
3. Whether a generic connection event is appropriate, how pass-through is represented, and whether branching is physical, logical, or both.
4. Endpoint cardinality, roles, and direction for a connection event.
5. Whether every event belongs to a closure and what tray/sleeve/position data is required.
6. Client-side endpoint, service/protection roles, and evidence needed to establish a complete path.
7. Allocation, operational, and verification vocabularies, unknown states, and status history/audit requirements.
8. Whether `SpliceConnection` should be renamed or split into separate connection/continuity models.
9. Identifier sources, deletion/archive policy, and any additional uniqueness constraints.

This implementation is a provisional Stage 2B foundation only. It does not complete Stage 2, implement APIs, trace a network, or visualize topology.
