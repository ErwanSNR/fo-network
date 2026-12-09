# Project Overview

## Purpose

DATACORE is an internal tool for PT Aplikanusa Lintasarta. It is intended to give network technicians a reliable view of fiber optic inventory and the explicitly recorded connections among cables, tubes, fiber cores, closures, splice points, and clients.

During a disruption, technicians need to establish which physical fiber components and recorded core connections lie along the affected route. The system must support technician-entered and technician-validated records; it must not infer a connection from matching labels or numbering.

## Scope of this foundation

The project includes a Next.js demonstration UI for dashboard, inventory, connections, topology, tracing, and settings. The screens use fictional local mock records; they do not create production inventory, connect to an API, or persist changes. The Prisma model and feature-owned Zod input schemas are provisional and are not an approved operational data contract.

No real network data is included. The trace and topology views demonstrate explicitly recorded mock relationships, not operational network tracing or geographic topology.

## Operational capabilities still planned

- Connect approved screens to a reviewed backend/API and persist technician-entered records.
- Validate the data model, identifiers, statuses, and relationship rules with network operations.
- Trace operational paths only from complete, verified connection records.
- Provide operational topology separately from the current schematic mock view.
- Identify a client only when its validated recorded connection path supports that conclusion.

## Technical baseline

- Next.js App Router and React with TypeScript strict mode.
- Tailwind CSS for styling.
- PostgreSQL with Prisma ORM 7.
- Zod for request and domain-input validation.
- The current topology is a schematic demo; React Flow (`@xyflow/react`) remains deferred until operational visualization requirements are confirmed.

The ORM is configured for PostgreSQL, with the provisional models documented in [Database Design](./DATABASE_DESIGN.md). No database URL is configured in the workspace and no migration has been applied. See [System Architecture](./SYSTEM_ARCHITECTURE.md) and [Open Questions](./OPEN_QUESTIONS.md).
