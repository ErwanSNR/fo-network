# Proposed ERD

**Status: provisional.** This diagram communicates the current design proposal, not confirmed implementation. Labels explicitly mark unconfirmed relationships and assumptions. No tables or migrations have been created.

```mermaid
erDiagram
    CABLE {
        UUID id PK "ASSUMPTION: surrogate identifier"
        TEXT assetIdentifier "OPEN: source and uniqueness scope"
    }

    TUBE {
        UUID id PK "ASSUMPTION: surrogate identifier"
        UUID cableId FK "ASSUMPTION: one parent cable"
        TEXT tubeIdentifier "OPEN: label and uniqueness"
    }

    CORE {
        UUID id PK "ASSUMPTION: surrogate identifier"
        UUID tubeId FK "ASSUMPTION: one parent tube"
        TEXT coreIdentifier "OPEN: label and uniqueness"
        TEXT allocationStatus "CONFIRMED: separate concept; values OPEN"
        TEXT operationalStatus "CONFIRMED: separate concept; values OPEN"
    }

    CLOSURE {
        UUID id PK "ASSUMPTION: surrogate identifier"
        TEXT closureIdentifier "OPEN: source and uniqueness"
        TEXT locationDescription "OPEN: requiredness"
    }

    CLOSURE_CABLE {
        UUID id PK "ASSUMPTION: placement record key"
        UUID closureId FK "ASSUMPTION: physical presence"
        UUID cableId FK "ASSUMPTION: physical presence"
        TEXT placementReference "OPEN: segment, repeated entry, or position"
    }

    CORE_CONNECTION_EVENT {
        UUID id PK "ASSUMPTION: event identity"
        UUID closureId FK "OPEN: optional location"
        TEXT condition "ASSUMPTION: type TBD; condition categories CONFIRMED"
        TEXT operationalStatus "OPEN: vocabulary and history"
        TEXT verificationStatus "OPEN: separate from operational status"
        TEXT sourceOrEvidence "CONFIRMED: preserve source; format OPEN"
    }

    CONNECTION_ENDPOINT {
        UUID id PK "ASSUMPTION: endpoint row key"
        UUID connectionEventId FK "ASSUMPTION: event association"
        UUID coreId FK "ASSUMPTION: participating core"
        TEXT endpointRole "OPEN: direction and role"
    }

    CLIENT {
        UUID id PK "ASSUMPTION: surrogate identifier"
        TEXT clientIdentifier "OPEN: source and uniqueness"
        TEXT displayName "OPEN: requiredness and data policy"
    }

    CLIENT_CONNECTION {
        UUID id PK "ASSUMPTION: association row key"
        UUID clientId FK "ASSUMPTION: client endpoint"
        UUID coreId FK "ASSUMPTION: core endpoint"
        TEXT verificationStatus "OPEN: vocabulary and workflow"
    }

    CABLE ||--o{ TUBE : "contains [CONFIRMED; one-parent FK ASSUMPTION]"
    TUBE ||--o{ CORE : "contains [CONFIRMED; one-parent FK ASSUMPTION]"

    CLOSURE ||--o{ CLOSURE_CABLE : "physical presence [direction partly CONFIRMED; association ASSUMPTION]"
    CABLE ||--o{ CLOSURE_CABLE : "placement [reverse cardinality and segmentation OPEN]"

    CLOSURE o|--o{ CORE_CONNECTION_EVENT : "location [event has zero-or-one closure; UNCONFIRMED]"
    CORE_CONNECTION_EVENT ||--o{ CONNECTION_ENDPOINT : "event participants [OPTIONAL ENTITY; endpoint count OPEN]"
    CORE ||--o{ CONNECTION_ENDPOINT : "participates [relationship/cardinality UNCONFIRMED]"

    CLIENT ||--o{ CLIENT_CONNECTION : "client endpoint [multiple cores possible CONFIRMED; row model ASSUMPTION]"
    CORE ||--o{ CLIENT_CONNECTION : "core endpoint [reverse cardinality UNCONFIRMED]"
```

## Reading the diagram

- `CABLE` to `TUBE` and `TUBE` to `CORE` show the confirmed containment directions. The single-parent foreign-key shape is still a proposed relational implementation.
- `CLOSURE_CABLE` means physical presence only. It does not imply a splice, core continuity, or a branch.
- `CORE_CONNECTION_EVENT` and `CONNECTION_ENDPOINT` are provisional candidates. `SpliceConnection` may be a more accurate name if events are only splices; pass-through semantics and branch endpoint cardinality remain unresolved.
- A `CLIENT_CONNECTION` is a client/core endpoint association. It is not an end-to-end path or proof that the client is connected.
- No `CableSegment`, `CorePassThrough`, service, or audit-history entity is shown as a finalized entity. Their need depends on operational answers.
- Relationship symbols communicate the proposed table shape, not approved field practice. Text labels identify confirmed facts and assumptions; no migration should be generated from this diagram alone.
