# Stage 2B Database Schema Review

**Review scope:** Current `prisma/schema.prisma` and Stage 2B design documents. This is a review only: no schema, migration, API, or database changes were made. The schema remains provisional and no operational behavior is treated as confirmed beyond the documented requirements.

## Executive summary

The schema has the required structural path from `Cable` to `Tube` to `Core`, keeps physical closure/cable presence separate from logical core endpoints, and does not impose global or parent-scoped natural-key uniqueness. It also keeps core allocation, operational status, and connection verification as separate fields.

It is **not ready for network tracing**. In particular, connection events may have zero or one endpoint, duplicate endpoint rows are allowed, event direction and branch semantics are undefined, pass-through is not represented unambiguously, and there is no policy for current versus historical records. Client validity intervals have no ordering rule. These are not reasons to invent constraints; they are approval items for network operations and prerequisites for a safe trace.

## Findings and recommendations

### 1. Cable → Tube → Core containment

**Classification: Important**

`Tube.cableId` and `Core.tubeId` are required foreign keys. A tube can reference one cable and a core can reference one tube; a cable or tube may have zero or more children. The schema enforces referential integrity but not a minimum child count. This is consistent with the stated containment direction, while the strict one-parent interpretation is still a modeling choice.

**Recommendation:** Confirm that tubes and cores each belong to exactly one parent inventory record. Keep the existing foreign keys if confirmed; do not add label-based identity or connectivity. The decision affects re-parenting, inventory integrity, and how components are identified if cable segmentation is introduced.

### 2. Closure ↔ Cable through ClosureCable

**Classification: Requires network operations confirmation**

`ClosureCable` requires one closure and one cable per row. The schema allows repeated rows for the same `(closureId, cableId)` pair because there is no composite unique constraint. This permits repeated entries or multiple segment references, but also permits accidental duplicate presence records. The row represents physical presence only and cannot establish a splice, core continuity, or branch.

**Recommendation:** Ask whether the same cable can enter a closure more than once, and whether a placement identifies a segment, entry, or position. If repeats are invalid, consider a scoped unique constraint after confirming its key. If repeats are meaningful, define a placement identity before adding uniqueness. The decision affects data quality, physical topology, and whether tracing can safely distinguish cable segments.

### 3. Duplicate endpoints within one connection event

**Classification: Critical**

`ConnectionEndpoint` has a surrogate ID and separate foreign keys, but no uniqueness constraint on `(spliceConnectionId, coreId)`. Therefore, duplicate rows can associate the same core with the same event, potentially with different roles. A trace could count duplicate participants as additional edges or branch legs.

**Recommendation:** Before tracing, define whether a core may participate more than once in one event. If not, enforce event/core uniqueness after operational approval. If multiple roles for one core are meaningful, model the role/leg identity explicitly instead of treating duplicate rows as independent edges. This affects endpoint writes, event interpretation, and graph construction.

### 4. One core participating in multiple connection events

**Classification: Requires network operations confirmation**

The schema allows a core to appear in any number of `ConnectionEndpoint` rows and events. This can represent changes over time or branching, but it can also leave multiple apparently current connections for the same core. There is no effective period or event lifecycle on `ConnectionEndpoint`, and `SpliceConnection.operationalStatus` has no approved values or temporal history.

**Recommendation:** Confirm whether multiple simultaneous connections are valid, how branch participation differs from history, and how superseded or disrupted events are identified. Keep multiple-event participation possible until answered; do not add a one-event-per-core constraint by assumption. Tracing must know which records are current and eligible before traversing a core.

### 5. Endpoint roles and branching semantics

**Classification: Critical**

`endpointRole` is optional free text. `SpliceConnection` plus multiple endpoint rows can group participants, but the schema defines neither direction nor which endpoint(s) are inputs and outputs. An unordered set of three or more cores does not specify whether they form a one-to-many branch, a many-to-one merge, several pairwise splices, or some other arrangement. Expanding every participant into a connected clique would invent connectivity.

**Recommendation:** Have network operations define whether an event is an undirected pair, directed one-to-many/many-to-one relation, or a group of pairwise connections. Then encode that rule with approved endpoint roles or explicit source/destination edge records and validate cardinality at the data boundary (and in the database where practical). This affects model shape and prevents false branches during tracing.

### 6. Connection event without a closure

**Classification: Requires network operations confirmation**

`SpliceConnection.closureId` is nullable, so an event can exist with no closure reference. This may be necessary if events can occur elsewhere or location is unknown, but `NULL` currently cannot distinguish “not applicable” from “not recorded.”

**Recommendation:** Confirm whether a closure is mandatory, optional, or one of potentially multiple locations. If null remains valid, define how unknown and not-applicable location are distinguished when that distinction matters. The answer affects location completeness checks and event entry, but a missing closure must not by itself imply a missing logical connection.

### 7. Identifier uniqueness scopes

**Classification: Requires network operations confirmation**

`Cable.assetIdentifier`, `Tube.tubeIdentifier`, `Core.coreIdentifier`, `Closure.closureIdentifier`, and `Client.clientIdentifier` are all nullable strings with no uniqueness constraints. This correctly avoids assuming global uniqueness, but does not prevent duplicate field identifiers. Potential scopes differ: tube labels may be local to a cable; core labels may be local to a tube or another field-defined scope; cable, closure, and client identifiers may come from separate systems, regions, or operators.

**Recommendation:** For each identifier, confirm its authoritative source, scope, whether values may be reused over time, and whether formatting such as leading zeros is significant. Add only the confirmed scoped constraint (possibly including a source/region or parent FK); do not apply global uniqueness by default. This affects lookup, duplicate detection, imports, and technician disambiguation.

### 8. ClientConnection validity interval

**Classification: Important**

`validFrom` and `validTo` are optional `TIMESTAMPTZ` values. Zod validates timestamp syntax, but neither Zod nor the database currently ensures a valid order. A record with `validTo` earlier than `validFrom` is possible. The schema also does not define whether a null bound means unbounded, unknown, or not applicable, or whether intervals may overlap for a client/core or service.

**Recommendation:** Confirm interval meaning and boundary convention. A common proposal is a half-open interval `[validFrom, validTo)` with any finite `validFrom < validTo`; adopt it only if operations agrees. Validate order in Zod and, if supported and approved, a database check constraint. Decide overlap rules only in the confirmed scope (for example, service or protection role). This affects historical client associations and determining which association is current.

### 9. Restrictive foreign keys, deletion, and archive behavior

**Classification: Important**

All relations use `onDelete: Restrict` and `onUpdate: Restrict`. This blocks deleting a referenced parent while dependent records remain, protecting referential integrity. For example, tubes or closure placements may block cable deletion; endpoint or client associations may block core deletion. It does not prevent deletion of unreferenced records, nor does it make child association rows immutable. Restrict is not an archive policy and does not retain prior values.

**Recommendation:** Keep restrictive behavior as the safe default until operations approves a lifecycle policy. Decide whether obsolete assets and connections are archived/deactivated, versioned, or hard-deleted when unreferenced. Avoid cascades for network records. This affects cleanup workflows, whether old paths remain explainable, and how a trace selects current records.

### 10. `createdAt` / `updatedAt` are not audit history

**Classification: Important**

The timestamps show record creation and most recent update only. `updatedAt` does not preserve prior field values, identify who made a change, explain why it changed, or retain deleted records. Repeated edits overwrite the only indication of the earlier state.

**Recommendation:** Confirm whether accountability and historical tracing require an append-only audit/change-history model, including actor, time, changed values, and evidence. Do not treat the current timestamps as sufficient history. This affects trace reproducibility, incident review, access control, and retention.

### 11. Status and condition integrity

**Classification: Requires network operations confirmation**

The schema separates `Core.allocationStatus` from `Core.operationalStatus`, and separates connection `operationalStatus` from `verificationStatus`. `SpliceConnection.condition` is a required free-form string, while all status fields are optional free-form strings. `ClientConnection.verificationStatus` is also separate. This preserves conceptual separation but permits misspellings, inconsistent wording, and ambiguous nulls. The meaning of `condition` may overlap with event type (splice/pass-through/branch) rather than operational state.

**Recommendation:** Define independent vocabularies and unknown/unset semantics for allocation, core operation, connection kind/condition, connection operation, and verification. Reuse a vocabulary only where the meanings are confirmed identical. Decide separately whether values should be enums, reference tables, or strings validated against application dictionaries. This affects consistent entry, reporting, and which records may be traversed.

### 12. Explicit core-to-core tracing readiness

**Classification: Critical**

The schema can store explicit core participants through `ConnectionEndpoint.coreId`; it never infers connectivity from matching labels. However, the database permits a `SpliceConnection` with zero or one endpoint, and the event/endpoint representation does not define whether two endpoints form an edge or how more endpoints connect. Foreign keys ensure referenced cores exist but do not prove the event is operational, verified, current, or a valid connection.

**Recommendation:** Before implementing tracing, require an approved event kind, endpoint cardinality and direction rules, duplicate-participant policy, current/history selection, and operational/verification eligibility rules. Reject or flag incomplete/ambiguous events rather than traversing them. This is a prerequisite for avoiding false connectivity claims.

### 13. Pass-through representation

**Classification: Critical**

The free-text `condition` could be populated with a pass-through label, but that alone does not encode which core or cable segment enters and exits a closure or prove continuity. `ClosureCable` only records cable presence. There is no cable-segment or pass-through-specific endpoint identity.

**Recommendation:** Confirm whether pass-through means the same core continues through a closure or continuity between separately identified segment endpoints, and what observation verifies it. Then choose a distinct continuity record or an explicitly defined connection-event form. Do not make a pass-through event traversable based only on cable presence or an unvalidated text condition. This affects future model fields and trace transitions.

### 14. Branching and physical versus logical topology

**Classification: Important**

Multiple `ConnectionEndpoint` rows can store multiple cores, but the schema does not distinguish a physical cable route branch from a logical core split. `ClosureCable` cannot prove either. The model can support participant grouping but not yet a safe directed branch graph.

**Recommendation:** Keep physical cable-route branching separate from logical core connectivity. Confirm the operational meaning and evidence for each; add segment/route relationships only if field workflows require them. This prevents a physical placement or branch display from becoming a logical core path.

### 15. Client-to-core association is not a proven client path

**Classification: Important**

`ClientConnection` links exactly one client and one core per row. Multiple rows are allowed, so it does not impose one core per client. Duplicate client/core rows are also allowed, and `serviceOrPathRole` is optional free text. The association does not identify a client-side termination or prove the route from the core to the client.

**Recommendation:** Confirm whether multiple rows represent concurrent services, protection, historical assignments, or duplicates, and what evidence identifies the client-side endpoint. Define a duplicate/overlap policy per approved service scope. A client may be called connected only after a complete supported path is established; this affects client reports and future trace output.

## Readiness gates before network tracing

Network operations must confirm, at minimum:

1. Identifier sources and uniqueness scopes, including cable segmentation and repeated closure placements.
2. Whether duplicate core participation in one event is valid and whether a core may have multiple current events.
3. Pairwise versus grouped event semantics, endpoint direction/roles, and branch cardinality.
4. Whether closures are required locations and how pass-through is explicitly evidenced.
5. Status vocabularies, unknown-state semantics, and which operational/verification states qualify for traversal.
6. Validity interval meaning, current-versus-historical selection, and whether change history is required.
7. Client service/termination semantics and the evidence required before reporting a client as connected.

Until these rules are approved and encoded, the schema can hold provisional references but cannot guarantee a valid trace. Physical presence, core connectivity, operational condition, verification, and client-path proof must remain distinct.
