# Questions for Network Operations

These are decision questions for Pak Wahyu. The proposed data model remains unverified until the answers are confirmed. Questions are prioritized by their effect on relationships and trace accuracy.

## Priority 1: identity and physical relationships

### Q1. Cable identity and segmentation

**Question for Pak Wahyu:** How is a cable uniquely identified in the field? Is one cable tracked continuously through every closure, or is it divided into separately identified segments? Can the same cable enter a closure more than once?

- **Why it matters:** Determines whether cable identity is global, whether a cable can have multiple placements in one closure, and what a cable segment means.
- **Entities/relationships:** `Cable`, `ClosureCable`, Cable–Closure.
- **Decision:** Cable identifier scope, whether a segment entity/reference is needed, and the uniqueness rule for a closure/cable placement.

### Q2. Tube and core identifiers

**Question for Pak Wahyu:** How are tube and individual core labels assigned? Are labels unique only within their parent cable/tube, and can leading zeros, colors, or other non-numeric labels occur?

- **Why it matters:** Prevents collisions and loss of field labels; matching numbers must never imply connectivity.
- **Entities/relationships:** `Tube`, `Core`, Cable–Tube, Tube–Core.
- **Decision:** Identifier data types, uniqueness scope, and field validation rules.

### Q3. What does cable presence in a closure mean?

**Question for Pak Wahyu:** When a cable is recorded at a closure, must we record its entry and exit, position, direction, or whether it is mid-span? Can a cable be present without terminating or being spliced there?

- **Why it matters:** Physical presence is not proof of a splice or core continuity.
- **Entities/relationships:** `Closure`, `ClosureCable`, Closure–Cable.
- **Decision:** Required placement attributes and whether a closure/cable pair can have multiple placement records.

## Priority 2: core connection and tracing semantics

### Q4. What is a pass-through?

**Question for Pak Wahyu:** When a core passes through a closure without being spliced, should that continuity be recorded explicitly? What field evidence confirms it?

- **Why it matters:** A closure containing a cable must not cause the system to infer that any of its cores connect to another core.
- **Entities/relationships:** `Core`, `ClosureCable`, `SpliceConnection` or a separately named core-continuity record.
- **Decision:** Whether pass-through is a connection event, a separate record type, or a verified property of a cable/core route.

### Q5. How are splices and branches recorded?

**Question for Pak Wahyu:** Is a splice recorded as a pair of core endpoints, or as one event with multiple endpoints? For a branch, how many input and output cores can one event contain, and is direction meaningful?

- **Why it matters:** A pairwise edge and a multi-endpoint event have different cardinalities and tracing behavior.
- **Entities/relationships:** `SpliceConnection`, `ConnectionEndpoint`, Core–SpliceConnection.
- **Decision:** Event-versus-edge representation, endpoint roles, and the allowed branch cardinality.

### Q6. Where is each core connection located?

**Question for Pak Wahyu:** Must every splice or pass-through be tied to a closure? Which tray, sleeve, port, or other location details are needed to identify it?

- **Why it matters:** A closure is a physical location, but not every core in it is connected; location details may be needed to validate a connection.
- **Entities/relationships:** `Closure`, `SpliceConnection`, `ConnectionEndpoint`.
- **Decision:** Whether the closure reference is required and which connection-location attributes to store.

### Q7. How do connections change over time?

**Question for Pak Wahyu:** When a splice is changed or a connection is disrupted, should the old record remain as history? How should a known disruption differ from a connection whose condition has not been checked?

- **Why it matters:** Overwriting or deleting records can make past and current traces misleading; operational condition and verification are different facts.
- **Entities/relationships:** `Core`, `SpliceConnection`, `ConnectionEndpoint`.
- **Decision:** Current-state fields versus history records, operational-status vocabulary, and a separate verification state.

### Q8. What does a cable branch mean?

**Question for Pak Wahyu:** When technicians say a cable branches into another cable, do they mean a physical route split, a core-level splice split, or both? What field records prove each?

- **Why it matters:** Physical cable co-location and logical core branching are not equivalent.
- **Entities/relationships:** `Cable`, `ClosureCable`, `SpliceConnection`, `ConnectionEndpoint`.
- **Decision:** Whether a physical segment/route relationship is needed in addition to core endpoint records.

## Priority 3: client and record governance

### Q9. How should client-to-core service be represented?

**Question for Pak Wahyu:** Can one client use several cores at the same time, for protection, or for different services? What record identifies the client-side endpoint and proves the complete path to that client?

- **Why it matters:** The system must not impose one core per client or claim a client is connected from an incomplete path.
- **Entities/relationships:** `Client`, `ClientConnection`, Client–Core.
- **Decision:** Whether a client/core association needs a service role, validity period, explicit path record, or other endpoint evidence.

### Q10. What statuses must technicians record?

**Question for Pak Wahyu:** Which allocation states and operational states are used for a core? Which states mean “not verified,” and how are status changes confirmed?

- **Why it matters:** Allocation and operational status must remain separate; unverified is not the same as active or disrupted.
- **Entities/relationships:** `Core`, `SpliceConnection`, their status attributes.
- **Decision:** Separate fields, allowed values, null/unknown handling, and whether state history is required.

### Q11. What evidence and audit trail are required?

**Question for Pak Wahyu:** For each manually entered or validated connection, what source, evidence, technician identity, verification time, and change history must be retained?

- **Why it matters:** Trace confidence depends on knowing whether a connection was observed and validated; user identity and retention also affect implementation.
- **Entities/relationships:** `SpliceConnection`, `ConnectionEndpoint`, `ClientConnection`; potentially a future user/audit record.
- **Decision:** Required provenance fields, verification workflow, and whether a separate audit entity is needed.

### Q12. How should a trace treat uncertain links?

**Question for Pak Wahyu:** If a route has a missing, contradictory, or unverified connection record, should the system stop, show a possible continuation, or show both with a warning? What must be true before it reports a client as connected?

- **Why it matters:** A trace must not turn uncertainty into a confirmed path or client connection.
- **Entities/relationships:** `SpliceConnection`, `ConnectionEndpoint`, `ClientConnection`, all connection relationships.
- **Decision:** Verification thresholds and the evidence required for a connected-client conclusion. This is a future behavior decision, not a tracing implementation in this stage.
