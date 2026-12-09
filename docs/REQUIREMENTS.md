# Requirements

## Confirmed functional requirements

1. Maintain fiber optic inventory.
2. Identify cables, tubes within cables, and individual fiber cores within tubes.
3. Manage closures and document which cables are present at them.
4. Record explicit core-to-core connection information.
5. Distinguish pass-through, splicing, and branching conditions.
6. Support forward and backward tracing over recorded connections.
7. Visualize network topology and identify clients supported by the traced path.
8. Allow technicians to enter and validate the actual network data.

## Non-negotiable domain rules

- A cable contains multiple tubes; a tube contains multiple individual cores.
- Matching core numbers do not establish a connection. Every connection must be explicitly recorded.
- A closure can contain multiple cables.
- Pass-through, splicing, and branching are distinct connection conditions.
- A client may use multiple cores; do not impose a one-to-one relationship without confirmation.
- Core allocation status and operational status are independent concepts and must be represented separately.
- Physical topology and logical core connectivity are not interchangeable.
- Report a client as connected only when the recorded path demonstrates the connection.
- Do not infer or fabricate actual inventory, topology, or client records.

## Data integrity and validation

- Validate technician-entered values at application boundaries with Zod.
- Preserve the source and confirmation state of connection records; the exact audit fields and workflow remain to be decided.
- A trace must follow recorded connection records and report gaps or ambiguity rather than inventing a continuation.
- Keep allocation and operational state independent in both data entry and reporting.

## Out of scope for Stage 1

- Final database schema, database migrations, or production data.
- Inventory CRUD, connection-record workflows, or trace algorithms.
- Interactive topology visualization and the React Flow dependency.
- Authentication, authorization, audit retention, deployment, and integration choices pending clarification.
