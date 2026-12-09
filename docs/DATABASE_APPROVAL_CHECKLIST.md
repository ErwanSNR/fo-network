# Database Design Approval Checklist

**Status: for network operations review. No item below is approved by this document.**

Recommendations are engineering proposals, not confirmed network facts. For every item, select an option only after Pak Wahyu or the responsible network operations staff confirms that it reflects field practice.

## 1. Cable identity and segmentation

**Exact question:** “How is a cable uniquely identified in the field? Is one cable tracked continuously through every closure, or is it divided into separately identified segments? Can the same cable enter a closure more than once?”

**Why it matters:** Determines cable identity, placement cardinality, and whether a trace follows one cable identity or connected cable segments.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. One continuous `Cable`; record placements at closures. | Small model; aligns with asset-level inventory if the identifier follows the entire physical cable. | Cannot distinguish cut/replaced sections or repeated entries without extra placement attributes; may imply continuity where records do not establish it. |
| B. `Cable` plus separately identified `CableSegment` records. | Represents boundaries and segment-specific endpoints; can support physical route tracing. | Adds a model and requires segment naming, ordering, and continuity rules that are not known. |
| C. Start with one cable record and allow repeatable `ClosureCable` placement rows with a field reference; add segments only if needed. | Preserves current uncertainty without inventing segment semantics; permits repeated placements if the reference is supplied. | Does not itself define continuity between segments or enforce field identity. |

**Recommendation (not confirmed):** Option C for the initial proposal; defer `CableSegment` until technicians confirm that segments are independently identified or required for tracing.

**Impact:** Prisma `Cable`/`ClosureCable` cardinality, the placement key, and any future `CableSegment` model. Tracing must stop at missing segment or connection evidence instead of treating physical cable presence as continuity.

**Approval:** [ ] A  [ ] B  [ ] C  [ ] Other: __________

## 2. Tube and core identifiers

**Exact question:** “How are tube and individual core labels assigned? Are labels unique only within their parent cable/tube, and can leading zeros, colors, or other non-numeric labels occur?”

**Why it matters:** Defines storage types, validation, and safe uniqueness scope. Labels are identifiers, not connection evidence.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Store labels as integers and enforce uniqueness within the parent. | Numeric sorting and compact constraints. | Loses leading zeros and cannot represent colors or mixed labels; assumes scope and uniqueness. |
| B. Store the field label as text; confirm parent-scoped uniqueness before adding a constraint. | Preserves field formatting and supports mixed labels; avoids prematurely constraining technician data. | Numeric sorting needs an explicit rule; duplicate labels may need later reconciliation. |
| C. Store a normalized number plus a separate color/label. | Supports structured filtering if the field convention is stable. | Requires a confirmed convention and migration/validation rules; risks encoding the wrong labeling system. |

**Recommendation (not confirmed):** Option B until field labels and uniqueness scope are confirmed.

**Impact:** `Tube`/`Core` attribute types, unique indexes, Zod schemas, and search sorting. Core labels must never be used by tracing to infer an edge.

**Approval:** [ ] A  [ ] B  [ ] C  [ ] Other: __________

## 3. Closure and cable placement

**Exact question:** “When a cable is recorded at a closure, must we record its entry and exit, position, direction, or whether it is mid-span? Can a cable be present without terminating or being spliced there?”

**Why it matters:** Defines whether the physical association is a simple inventory link or a repeated placement record. Co-location must not create a logical connection.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. One unique `(closureId, cableId)` row. | Simple many-to-many association and easy inventory lookup. | Cannot represent repeated entry, multiple segments, or separate positions for the same cable in one closure. |
| B. Repeatable placement rows with entry/exit/segment references. | Can represent mid-span and repeated placements without asserting a splice. | Requires a confirmed definition of a placement and a key/uniqueness rule. |
| C. Record only cable presence; add placement details later. | Minimal initial model; avoids unsupported physical detail. | Less useful for physical route visualization and may need a migration if placement detail becomes required. |

**Recommendation (not confirmed):** Option B only if those placement details are captured in current operations; otherwise use C. Do not enforce the pair uniqueness from A without confirmation.

**Impact:** `ClosureCable` shape, foreign keys, and uniqueness. Physical topology can show a cable at a closure, but tracing still requires explicit core-level evidence.

**Approval:** [ ] A  [ ] B  [ ] C  [ ] Other: __________

## 4. Core-to-core connection record and endpoint cardinality

**Exact question:** “Is a splice recorded as a pair of core endpoints, or as one event with multiple endpoints? For a branch, how many input and output cores can one event contain, and is direction meaningful?”

**Why it matters:** Determines whether one record is an edge or a grouped event, how branching is represented, and where condition, evidence, and verification are stored.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Pairwise rows with `fromCoreId` and `toCoreId`. | Simple two-endpoint foreign keys and straightforward edge queries. | A branch becomes multiple rows; shared event-level location/evidence/status can be duplicated or inconsistent. |
| B. `CoreConnectionEvent` plus `ConnectionEndpoint` rows. | Groups participants, condition, evidence, and verification; can represent multi-endpoint events. | Endpoint roles, event cardinality, and direction must be confirmed; extra relation and validation are required. |
| C. Pairwise rows grouped under a parent event. | Keeps binary edges while preserving shared event metadata. | More complex than A; group membership and event-to-edge consistency require rules. |

**Recommendation (not confirmed):** Option B if a branch is one operationally verified event with shared evidence; otherwise select A or C after the technician workflow is known. Do not finalize endpoint minimums, maximums, or roles before that review.

**Impact:** Whether Prisma contains `CoreConnectionEvent`, `ConnectionEndpoint`, or pairwise fields; Zod endpoint validation; future tracing graph construction and event-level reporting.

**Approval:** [ ] A  [ ] B  [ ] C  [ ] Other: __________

## 5. Branching: physical cable branch versus logical core branch

**Exact question:** “When technicians say a cable branches into another cable, do they mean a physical route split, a core-level splice split, or both? What field records prove each?”

**Why it matters:** Physical route branching and core-level connectivity are different facts. A closure containing multiple cables proves neither.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Model only core-level branch events; defer physical route branches. | Meets explicit core-connectivity needs without asserting cable geometry. | Physical route topology remains incomplete. |
| B. Model physical route/segment relationships separately from core endpoints. | Keeps physical and logical topology distinct and can support both views. | Requires confirmed route-segment identity, direction, and branch evidence; adds models. |
| C. Treat cable co-location at a closure as a physical branch. | Minimal data entry. | Incorrectly equates presence with a route branch and can produce false paths; not recommended. |

**Recommendation (not confirmed):** Option A until field terminology and evidence are clarified; add B only when physical branch records have a confirmed definition. Reject C.

**Impact:** Potential `CableSegment`/route entities versus core endpoint events. Tracing must use only explicit logical core connections; physical branch display must not be used as a logical path.

**Approval:** [ ] A  [ ] B  [ ] C rejected  [ ] Other: __________

## 6. Pass-through

**Exact question:** “When a core passes through a closure without being spliced, should that continuity be recorded explicitly? What field evidence confirms it?”

**Why it matters:** A cable placement does not establish that a specific core continues through a closure. Pass-through is required to remain distinct from splicing.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Record pass-through as a distinct condition on a generic core-connection event. | Keeps event condition and verification together; can be queried with other connection records. | May misrepresent physical continuity as a connection between two different cores; depends on segment/end identity and field semantics. |
| B. Use a separate `CorePassThrough`/continuity record tied to a closure and confirmed core or segment endpoints. | Makes the distinction from a splice explicit. | Adds a model; endpoint identity and evidence rules remain to be defined. |
| C. Store only cable presence; infer pass-through from it. | Lowest data-entry cost. | Cannot prove core continuity and violates explicit-record requirements; reject. |

**Recommendation (not confirmed):** Choose A or B only after Pak Wahyu defines what is observed and recorded. Prefer B if pass-through joins segment endpoints without being a splice. Reject C.

**Impact:** Event kind or additional Prisma model, required endpoint fields, verification, and trace transitions through closures. No inferred pass-through should be traversable.

**Approval:** [ ] A  [ ] B  [ ] C rejected  [ ] Other: __________

## 7. Closure location for a connection

**Exact question:** “Must every splice or pass-through be tied to a closure? Which tray, sleeve, port, or other location details are needed to identify it?”

**Why it matters:** Determines whether a closure foreign key is mandatory and whether event location needs finer granularity.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Require exactly one `closureId` for each connection event. | Simple location queries and integrity. | Rejects events without a closure or events that span/relate to more than one closure if those occur. |
| B. Allow optional `closureId`; add local detail only when confirmed. | Avoids asserting every event is closure-bound. | Some records may lack a location needed for technician review or tracing. |
| C. Add a separate connection-location entity. | Could model multiple work locations or sublocations. | Unnecessary complexity unless operations requires multiple locations or temporal location history. |

**Recommendation (not confirmed):** Option B until it is confirmed that each event occurs at one closure; use C only if multiple/sub-location semantics are real.

**Impact:** `CoreConnectionEvent.closureId` nullability or a location relation; trace diagnostics can report missing location without treating it as missing connectivity.

**Approval:** [ ] A  [ ] B  [ ] C  [ ] Other: __________

## 8. Client-to-core relationship and path proof

**Exact question:** “Can one client use several cores at the same time, for protection, or for different services? What record identifies the client-side endpoint and proves the complete path to that client?”

**Why it matters:** One-to-one is prohibited by the current requirement; endpoint association is not the same as a complete network path.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. `ClientConnection` rows associate a client with individual core endpoints; path is established from explicit verified connection records. | Simple many-to-many association; does not store a potentially stale duplicate path. | Needs clear service/endpoint semantics; full connectivity depends on future graph validation. |
| B. Add `Service`/`ClientService` and explicit path membership records. | Distinguishes multiple services, protection, and selected paths. | Requires service identity and path-maintenance rules not yet known; risks duplicated or stale path state. |
| C. One `Core` foreign key on `Client`. | Very simple. | Violates the stated possibility of multiple cores; reject. |

**Recommendation (not confirmed):** Option A initially, with no one-to-one constraint. Add B only if operations confirms service-level/path-specific assignments. Reject C.

**Impact:** `ClientConnection` cardinality and any future service/path tables. A client is not reportable as connected based solely on a row in this association.

**Approval:** [ ] A  [ ] B  [ ] C rejected  [ ] Other: __________

## 9. Operational status, verification, evidence, and history

**Exact questions:**

- “When a splice is changed or a connection is disrupted, should the old record remain as history? How should a known disruption differ from a connection whose condition has not been checked?”
- “Which allocation states and operational states are used for a core? Which states mean ‘not verified,’ and how are status changes confirmed?”
- “For each manually entered or validated connection, what source, evidence, technician identity, verification time, and change history must be retained?”

**Why it matters:** A disrupted connection is not the same as an unverified record. Allocation, operational condition, and verification must not be collapsed into one status.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Store current allocation, operational, and verification fields separately; update current values only. | Simple reads; preserves the required conceptual separation. | Does not retain prior status changes unless another audit mechanism exists. |
| B. Store separate current values plus append-only status/evidence history. | Supports historical tracing and accountability. | More tables, write workflow, retention policy, and query complexity. |
| C. Use one combined status field for active/disrupted/unverified/allocated. | Fewer fields. | Conflates independent states and cannot represent combinations; reject. |

**Recommendation (not confirmed):** Require separate concepts (A or B); choose B only if Pak Wahyu confirms history and audit needs. Do not freeze enum values or default unknown states without approval. Reject C.

**Impact:** Core and connection-event fields or history entities, edit behavior, delete policy, and trace selection of current versus historical links. A trace must not treat unverified as operationally active.

**Approval:** [ ] A  [ ] B  [ ] C rejected  [ ] Other: __________

## 10. Handling missing, conflicting, or unverified links in a trace

**Exact question:** “If a route has a missing, contradictory, or unverified connection record, should the system stop, show a possible continuation, or show both with a warning? What must be true before it reports a client as connected?”

**Why it matters:** Prevents an incomplete or uncertain path from becoming a false connected-client conclusion.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Return only fully verified paths; stop at uncertainty. | Conservative and minimizes false-positive connectivity. | May hide useful investigation leads from technicians. |
| B. Show verified paths and separately labeled possible/incomplete continuations. | Supports fault investigation while communicating uncertainty. | Requires precise confidence labels and UI safeguards; users may misread a possible path. |
| C. Treat missing/unverified links as connected. | Simplifies output. | Invents connectivity and violates the confirmed requirements; reject. |

**Recommendation (not confirmed):** Option B for investigation, with only fully supported paths labeled “connected”; use A if operations prefers conservative trace output. Reject C.

**Impact:** Verification fields, trace result states, and client-identification rules. This is a future behavior design only; no tracing algorithm is part of this package.

**Approval:** [ ] A  [ ] B  [ ] C rejected  [ ] Other: __________

## 11. Delete, archive, and natural-key constraints

**Exact questions:**

- “May technicians delete inventory or connection records, or must they be archived?”
- “Which identifiers are authoritative, and within what scope must they be unique?”

**Why it matters:** Cascade deletion can erase connection evidence; premature uniqueness can reject valid field labels or segments.

| Option | Advantages | Disadvantages |
|---|---|---|
| A. Restrict deletion of referenced records; archive or deactivate through an approved status/history workflow. | Prevents accidental loss of topology; preserves foreign-key integrity. | Requires an approved archive workflow and may retain obsolete data. |
| B. Allow hard deletes only for unreferenced records, with restrictive foreign keys. | Clear referential integrity; limited deletion is possible. | Does not preserve prior state for unreferenced records. |
| C. Cascade deletes through inventory and connection records. | Convenient cleanup. | Risks silent loss of documented paths and evidence; reject for network records. |

**Recommendation (not confirmed):** Option A as a safe provisional policy; use restrictive foreign keys and no cascades. Defer natural-key unique constraints until the identifier source and scope are confirmed.

**Impact:** Prisma `onDelete` behavior, archive fields/history, and unique indexes. Tracing history and existing client paths must not disappear as a side effect of deleting an inventory record.

**Approval:** [ ] A  [ ] B  [ ] C rejected  [ ] Other: __________

## Approval and execution gates

- [ ] Network operations has answered the questions above or explicitly approved a provisional choice for each unresolved model decision.
- [ ] Approved entity names, cardinalities, endpoint rules, status vocabularies, and identifier constraints are recorded.
- [ ] The authorized development PostgreSQL database is configured locally through `.env`; do not send credentials in this document or chat.
- [ ] Schema, migrations, CRUD APIs, and database tests may proceed after the design decisions are approved.

**Approver / role:** ____________________  
**Date:** ____________________  
**Notes / evidence reference:** ____________________
