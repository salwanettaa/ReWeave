# Proposal

## Why

The repository has a detailed deal and approval design, but no implemented deal behavior. A small deterministic core gives the team a safe shared foundation for the demo while keeping price calculations out of the LLM and approvals tied to one immutable terms version.

## What Changes

- Add deterministic landed-cost and buyer-savings calculations for deal terms.
- Add immutable terms versioning and a pure state transition for dual company approval.
- Implement the 14-model Prisma data contract and generate its initial PostgreSQL migration without applying it to a shared database.
- Add unit tests and a handoff contract so UI, Buyer, and Producer work can integrate without editing the same core files.

## Capabilities

### New Capabilities
- `deal-core`: Deterministic deal economics, terms versioning, and dual approval state transitions.

### Modified Capabilities

## Impact

- `src/lib/engine/deal-core.ts`, `prisma/schema.prisma`, the initial migration, and unit tests.
- `docs/agent-context/deal-core.md` for contracts and team integration.
- HTTP routes and authentication remain out of scope for this slice; they depend on the shared demo context and the other members' vertical flows.
