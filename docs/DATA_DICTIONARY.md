# Provisional Data Dictionary

**Status:** Describes the Stage 2B Prisma models, not an approved final data-entry contract. Requirements marked **CONFIRMED** are supported by the project requirements. Proposed fields, types, nullability, and relationship shapes are **ASSUMPTIONS** unless explicitly stated otherwise. Operational decisions remain **OPEN** until confirmed by network operations.

All models use a database-generated UUID primary key and system-created/updated timestamps. The database has no unique constraints beyond primary keys. Foreign-key deletion/update behavior is restrictive. Nullability below describes the current implementation.

## Cable

**Purpose:** Inventory a physical cable.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key; implementation choice (**ASSUMPTION**). |
| `assetIdentifier` | TEXT | No | Optional field identifier; source, requiredness, and uniqueness scope are **OPEN**. |
| `displayName` | TEXT | No | Optional human-readable name (**ASSUMPTION**). |
| `cableType` | TEXT | No | Optional category; vocabulary is **OPEN**. |
| `fiberCapacity` | INTEGER | No | Optional positive integer validated by Zod; whether to record it and its meaning are **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps; not an audit history (**ASSUMPTION**). |

**Relationship:** One cable contains multiple tubes (**CONFIRMED**); implementing each tube with one required parent cable is the proposed FK representation (**ASSUMPTION**). No cable identifier uniqueness is enforced.

## Tube

**Purpose:** Represent a tube within a cable.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key. |
| `cableId` | UUID / FK | Yes | Parent `Cable`; FK existence is enforced; one-parent representation is an **ASSUMPTION**. |
| `tubeIdentifier` | TEXT | No | Optional field label; format and uniqueness within cable are **OPEN**. |
| `colorCode` | TEXT | No | Optional color label; relationship to tube identifier is **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps. |

**Relationship:** A tube contains multiple cores (**CONFIRMED**). No `(cableId, tubeIdentifier)` uniqueness is enforced.

## Core

**Purpose:** Represent an individual fiber core in a tube.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key. |
| `tubeId` | UUID / FK | Yes | Parent `Tube`; FK existence is enforced; one-parent representation is an **ASSUMPTION**. |
| `coreIdentifier` | TEXT | No | Optional field label; label format and uniqueness within a tube are **OPEN**. Matching labels never imply connectivity (**CONFIRMED**). |
| `allocationStatus` | TEXT | No | Optional allocation state; separate from operational state (**CONFIRMED**); values and unknown handling are **OPEN**. |
| `operationalStatus` | TEXT | No | Optional current operational state; separate from allocation state (**CONFIRMED**); values/history are **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps. |

No natural or composite uniqueness is enforced. Allocation and operational status are plain strings; no vocabulary is assumed.

## Closure

**Purpose:** Represent a physical closure.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key. |
| `closureIdentifier` | TEXT | No | Optional field identifier; source, requiredness, and uniqueness are **OPEN**. |
| `displayName` | TEXT | No | Optional human-readable name (**ASSUMPTION**). |
| `locationDescription` | TEXT | No | Optional descriptive location; whether coordinates or other location data are needed is **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps. |

One closure may contain multiple cables (**CONFIRMED**). Whether each connection event must reference a closure is **OPEN**.

## ClosureCable

**Purpose:** Record physical cable presence/placement at a closure. This is not a logical connection.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key (**ASSUMPTION**). |
| `closureId` | UUID / FK | Yes | Required `Closure` reference. |
| `cableId` | UUID / FK | Yes | Required `Cable` reference. |
| `segmentOrEntryReference` | TEXT | No | Optional repeated-entry/segment reference; semantics are **OPEN**. |
| `entryPosition`, `exitPosition` | TEXT | No | Optional physical position labels; use in field practice is **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps. |

No `(closureId, cableId)` uniqueness is enforced so the database does not prohibit repeated placement records. The association structure and reverse cable-to-closure cardinality remain **ASSUMPTIONS/OPEN**.

## SpliceConnection

**Purpose:** Provisional record for an explicitly documented core connection condition. The name may not accurately describe pass-through or branching and requires confirmation.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key. |
| `closureId` | UUID / nullable FK | No | Optional `Closure` reference; whether required or whether multiple locations are possible is **OPEN**. |
| `condition` | TEXT | Yes | Required non-empty free-form condition; allowed values/semantics are **OPEN**. Splice, pass-through, and branching must remain distinct (**CONFIRMED**). |
| `operationalStatus` | TEXT | No | Optional operational state, separate from verification; values/history are **OPEN**. |
| `verificationStatus` | TEXT | No | Optional verification state, separate from operational condition; values/workflow are **OPEN**. |
| `sourceOrEvidence` | TEXT | No | Optional provenance; source/evidence must be preserved (**CONFIRMED**), format and requiredness are **OPEN**. |
| `recordedAt`, `verifiedAt` | TIMESTAMPTZ | No | Optional event-recorded and verification times; audit requirements are **OPEN**. |
| `notes` | TEXT | No | Optional notes; content/retention rules are **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps; they do not preserve prior changes. |

The record can have zero or more `ConnectionEndpoint` rows at the database level. Minimum/maximum participant counts, direction, and endpoint roles are not enforced.

## ConnectionEndpoint

**Purpose:** Associate a connection record with an explicitly identified core; supports possible multi-endpoint/branch records without making a pairwise assumption.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key (**ASSUMPTION**). |
| `spliceConnectionId` | UUID / FK | Yes | Required connection record reference. |
| `coreId` | UUID / FK | Yes | Required actual `Core` reference; this is the explicit participant, never a matching label. |
| `endpointRole` | TEXT | No | Optional role/direction label; meaning and vocabulary are **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps. |

No uniqueness or endpoint-count constraint is enforced. The event/group model and endpoint relationship are provisional.

## Client

**Purpose:** Represent a client that may be associated with recorded network endpoints.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key. |
| `clientIdentifier` | TEXT | No | Optional identifier; authoritative source and uniqueness scope are **OPEN**. |
| `displayName` | TEXT | No | Optional name; need and data-handling rules are **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps. |

The capability to identify clients is **CONFIRMED**; the proposed identifier fields and handling are not.

## ClientConnection

**Purpose:** Record a client-to-core endpoint association, not proof of an end-to-end connected path.

| Attribute | Type | Required? | Description, validation, and status |
|---|---|---:|---|
| `id` | UUID | Yes | Surrogate primary key (**ASSUMPTION**). |
| `clientId` | UUID / FK | Yes | Required `Client` reference. |
| `coreId` | UUID / FK | Yes | Required `Core` reference. |
| `serviceOrPathRole` | TEXT | No | Optional service/protection/path role; semantics are **OPEN**. |
| `verificationStatus` | TEXT | No | Optional association verification state; vocabulary/workflow are **OPEN**. |
| `sourceOrEvidence` | TEXT | No | Optional evidence/source; requiredness and format are **OPEN**. |
| `validFrom`, `validTo` | TIMESTAMPTZ | No | Optional validity interval; history and interval rules are **OPEN**. |
| `createdAt`, `updatedAt` | TIMESTAMPTZ | Yes | System timestamps. |

A client may potentially use multiple cores (**CONFIRMED**). No one-to-one or pair uniqueness is enforced. This association alone does not establish that a client is connected.

## Shared validation and integrity rules

- Zod create/update schemas exist for each implemented model. Supplied text is trimmed and cannot be blank; optional values may be omitted or explicitly `null`.
- UUIDs are validated for relationship inputs, and timestamps require ISO datetime strings with an offset.
- `fiberCapacity`, when supplied, must be a positive integer.
- Condition/status values remain free text; no operational enum is assumed.
- Database FKs reject missing referenced records. FKs use `Restrict` for deletion and updates; there are no cascading deletes.
- There are no natural-key unique constraints, cross-field time checks, endpoint minimums, or status-history tables.
- Validation of input shape does not verify connectivity or establish a connected client.
