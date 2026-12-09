# Relationship Analysis

**Status:** Describes the provisional Stage 2B Prisma relationship implementation. Confirmed requirements are separated from proposed FK/cardinality choices. Database constraints do not imply that actual network records have been entered or validated.

## Implemented relationship summary

| Entity A | Entity B | Implemented shape | Status and interpretation |
|---|---|---|---|
| Cable | Tube | One-to-many; required `Tube.cableId` FK. | Cable contains multiple tubes is **CONFIRMED**. Enforcing one parent per tube is the chosen provisional representation (**ASSUMPTION**). |
| Tube | Core | One-to-many; required `Core.tubeId` FK. | Tube contains multiple cores is **CONFIRMED**. Enforcing one parent per core is the chosen provisional representation (**ASSUMPTION**). |
| Closure | ClosureCable | One-to-many; required `ClosureCable.closureId` FK. | A closure may contain multiple cables (**CONFIRMED**); modeling each presence as a row is an **ASSUMPTION**. |
| Cable | ClosureCable | One-to-many; required `ClosureCable.cableId` FK. | Reverse cardinality, repeated entry, and segmentation are **OPEN**. No pair uniqueness is enforced. |
| Closure | Cable | Many-to-many through `ClosureCable`. | Only closure-to-multiple-cable presence is **CONFIRMED**. Association form and reverse cardinality remain **ASSUMPTIONS/OPEN**. Physical presence is not logical connectivity. |
| Closure | SpliceConnection | One-to-many; optional `SpliceConnection.closureId`. | That every event occurs at one closure is **OPEN**; nullability avoids assuming it. |
| SpliceConnection | ConnectionEndpoint | One-to-many; each endpoint row has a required connection FK. | The endpoint entity is a provisional model for possible grouped events/branches. Endpoint counts and roles are **OPEN** and not constrained. |
| Core | ConnectionEndpoint | One-to-many; each endpoint row has one required core FK. | Explicit core identity is needed (**CONFIRMED**); event shape and whether a core can participate in multiple current/historical events are **OPEN**. |
| Client | ClientConnection | One-to-many; required client FK. | Client-to-multiple-core use is possible (**CONFIRMED**); row model is an **ASSUMPTION**. |
| Core | ClientConnection | One-to-many; required core FK. | Shared-core, service, and temporal cardinality are **OPEN**; no uniqueness is enforced. |
| Client | Core | Many-to-many through `ClientConnection`. | A client may potentially use multiple cores (**CONFIRMED**). Actual service cardinality/path semantics are **OPEN**; no one-to-one rule is applied. |

All foreign keys use restrictive deletion/update behavior and have indexes. There are no natural-key or pair uniqueness constraints. `ConnectionEndpoint` and `ClientConnection` do not impose minimum row counts or prove a valid complete path.

## Containment: Cable and Tube; Tube and Core

The domain requirements confirm that a cable contains multiple tubes and each tube contains multiple individual cores. The implementation uses one required parent FK on each child model. This supports ordinary inventory containment while preserving labels as optional text and leaving label uniqueness unenforced.

Operations should still confirm whether the one-parent interpretation matches field records and whether labels are unique within parents. A core label is never evidence of a connection; endpoints point to core UUID records.

## Physical Cable and Closure presence

`ClosureCable` represents a physical presence/placement association between a cable and closure. It can contain optional segment/entry, entry-position, and exit-position references. No uniqueness on `(closureId, cableId)` is imposed, allowing multiple placement rows until repeated entry/segment semantics are answered.

This entity does not represent a splice, a cable route branch, or core continuity. Multiple cables present at one closure do not prove that any cable cores are joined.

## Closure and SpliceConnection

`SpliceConnection.closureId` is optional and restrictive. This permits an explicitly recorded event without asserting every event is tied to exactly one closure. Whether location is required, may be multiple, or needs tray/sleeve/port detail remains open.

## Core and SpliceConnection through ConnectionEndpoint

`SpliceConnection` holds the event-level condition and optional location, state, evidence, and time information. `ConnectionEndpoint` associates each event with actual `Core` identities. This event/endpoint representation is provisional and may support multi-participant events, but the schema imposes no endpoint count, direction, role vocabulary, or rule that the endpoints form one physical splice.

The model is named `SpliceConnection` because that name is requested for this stage. It may be semantically too narrow if it stores pass-through or branching conditions. Operations must decide whether to rename it to a generic connection event or split distinct event types before stable production use.

## Client and Core through ClientConnection

`ClientConnection` links one client and one core per row. Multiple rows are allowed, and a client can potentially use multiple cores (**CONFIRMED**). Service/path role, evidence, verification, and validity fields are optional and their semantics are open.

The association means only that a client/core endpoint relation was recorded. It does not prove the route between that core and the client. A future tracing result may identify a client as connected only when all required path edges are present and satisfy the approved verification policy.

## Connection logic distinctions

- **Core-to-core connection:** must use explicit endpoint rows linked to actual `Core` records. The database schema does not yet enforce a minimum of two endpoints; incomplete events may exist and must not be presented as confirmed connectivity.
- **Splicing:** a condition recorded on a connection event with its participating cores. Exact condition values remain unconfirmed.
- **Pass-through:** must remain distinct from splicing. `ClosureCable` cannot prove that a particular core passes through unchanged. It is not safe to treat pass-through as traversable until its operational representation and evidence are approved.
- **Branching:** logical core branching may use multiple event endpoints if operations confirms that interpretation. Physical route branching is a separate fact and is not represented by the current models.
- **Disruption:** may be represented as an operational condition separate from verification, but allowed values and historical state retention are not implemented.
- **Unverified connection:** verification is a separate optional field. Empty/unknown verification must not be interpreted as verified.
- **Client path:** a `ClientConnection` row is an endpoint association only; no tracing algorithm or path proof exists in Stage 2B.

## Integrity and unresolved constraints

Implemented: surrogate UUID keys, required FKs for contained/association records, restrictive deletion/update, and FK indexes.

Deferred: natural-key uniqueness, placement uniqueness, endpoint cardinality/direction, status values, valid-time ordering, historical versions/audit records, archive policy, and invariants tying event conditions to endpoint topology. These need operational approval and should not be inferred from this provisional schema.
