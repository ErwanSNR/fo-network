# Data Model Review — Stage 1.5

**Status:** This is the original Stage 1.5 proposal. Stage 2B has since added provisional Prisma models; see [STAGE_2B_IMPLEMENTATION_REPORT.md](./STAGE_2B_IMPLEMENTATION_REPORT.md). This review remains a record of requirements and unresolved operational decisions, not approval of the implemented schema.

## Review scope

At the time of this review, this was a documentation proposal based on the Stage 1 requirements and Prisma setup. It did not modify `schema.prisma`, create migrations or tables, add API behavior, or introduce network data. Proposed database attributes and cardinalities below are not operational facts.

## 1. Confirmed requirements

- A cable contains multiple tubes, and each tube contains multiple individual cores.
- Core-to-core connections must be explicitly documented; matching core numbers do not establish a connection.
- A closure may contain multiple cables.
- Pass-through, splicing, and branching are distinct conditions.
- A client may potentially use multiple cores; do not impose one-to-one.
- Core allocation status and operational status must be separate.
- Physical cable topology and logical core connectivity are different concepts.
- A client is connected only when the recorded path supports that conclusion.
- Technicians manually enter and validate the actual network data.
- Connection records need source/confirmation information; exact fields and workflow remain undecided.

These statements confirm required behavior, not every proposed table, identifier, or constraint.

## 2. Unverified assumptions

- UUID primary keys and proposed identifier fields are suitable for inventory.
- Tube identifiers are unique within a cable and core identifiers within a tube.
- A `ClosureCable` association is enough to represent physical cable placement, possibly with entry/exit/segment details.
- A closure can be represented as the location of a connection event.
- A `SpliceConnection` event plus `ConnectionEndpoint` rows can represent all splice/branch cases.
- Pass-through can be represented within the connection-event concept; it may instead require a separately named continuity record.
- `ClientConnection` should associate a client with core endpoint(s), optionally with a service role and time range.
- Verification status should be separate from operational status, and current status/history should be persisted.
- A reverse Cable-to-Closure many-to-many is useful, but segment/placement cardinality has not been confirmed.

All of these are proposals, not confirmed network facts.

## 3. Proposed entities

See the detailed fields and candidate constraints in [DATA_DICTIONARY.md](./DATA_DICTIONARY.md).

- `Cable`, `Tube`, and `Core` for the confirmed containment hierarchy.
- `Closure` for physical closure records.
- `ClosureCable` as a proposed physical-presence association, not a logical connection.
- `SpliceConnection` as a proposed explicit core-connection event; its name and scope need validation.
- `ConnectionEndpoint` as an optional additional association, only if event-level branching or multi-endpoint splices require it.
- `Client` and `ClientConnection` for client identity and explicit service/core endpoint associations.

No separate technician/user, audit-history, cable-segment, or connection-path entity is approved. Add one only if the corresponding operational workflow requires it.

## 4. Proposed relationships

- `Cable 1 — many Tube` — the cable-to-multiple-tube containment is **confirmed**; enforcing one parent cable per tube is a proposed implementation.
- `Tube 1 — many Core` — the tube-to-multiple-core containment is **confirmed**; enforcing one parent tube per core is a proposed implementation.
- `Closure many — many Cable` through a proposed `ClosureCable` — one direction (a closure can contain multiple cables) is **confirmed**; reverse cardinality and placement semantics are **unverified**.
- `Closure 1 — many SpliceConnection` — **unverified**; only if each event is located at one closure.
- `SpliceConnection 1 — many ConnectionEndpoint` and `Core 1 — many ConnectionEndpoint` — **unverified** event-based proposal for branch/multiple endpoints.
- `Client many — many Core` through `ClientConnection` — **proposed**; a client may potentially use multiple cores, but service cardinality and semantics are **unverified**.

Physical placement, core connection, and client-path evidence must remain separate. See [RELATIONSHIP_ANALYSIS.md](./RELATIONSHIP_ANALYSIS.md).

## 5. Critical unresolved questions

1. How are cables and cable segments identified across closures, including repeated entry or mid-span placement?
2. What field identifiers and uniqueness scope apply to tube and core labels?
3. Does pass-through need its own explicit record, and what observation confirms continuity?
4. Is a splice/branch a pairwise edge or a multi-endpoint event? What endpoint roles and branch cardinalities occur?
5. Must each event reference a closure, and what tray/sleeve/port location details are required?
6. How are current disrupted connections distinguished from unverified connections, and is connection history retained?
7. Can a client use multiple cores concurrently, and what data demonstrates the complete client-side path?
8. What status vocabularies, evidence, technician identity, and audit history are required?
9. How should tracing treat missing, contradictory, or unverified links before declaring a client connected?

Direct questions, rationale, affected entities, and dependent decisions are in [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md).

## 6. Recommended database design direction

Use PostgreSQL foreign keys for confirmed containment and explicit association records for relationships that have meaningful attributes. Keep physical cable placement separate from explicit core-level connection events. Represent a connection using actual core identities, never label equality. Preserve connection condition, operational state, and verification/evidence as distinct concepts; preserve the required separation between core allocation and operational status.

Prefer the smallest model that can be validated with technicians. Do not force connection events to be pairwise or multi-endpoint until branch workflows are known. Do not add a direct cable-to-cable relation from closure co-location. Treat `ClientConnection` as an endpoint association, not proof of a complete connected path.

## 7. Items requiring approval before Stage 2

- Field identifiers, types, requiredness, and uniqueness scope for cable, closure, tube, and core.
- Whether cables are continuous assets or segment-based, and the exact `ClosureCable` placement meaning/cardinality.
- The definitions and record shape for splicing, pass-through, and branching, including endpoint cardinality.
- Whether a connection must belong to one closure and what local position details are required.
- Client identifiers, multi-core/service semantics, and the evidence needed to establish an end-to-end client path.
- Allocation, operational, and verification status vocabularies, plus whether status history is required.
- Technician/source/evidence fields, review workflow, access control, and retention requirements.
- Whether any proposed natural-key constraints or additional entities are valid for actual records.

After these decisions are approved, the provisional Prisma models can be revised and finalized, and an approved development migration can be prepared. Until then, the current Stage 2B schema remains provisional and must not be treated as the final operational model.
