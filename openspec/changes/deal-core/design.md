# Design

## Context

The repository had no business models or deal routes. This slice creates the Prisma data contract and offline initial migration alongside the pure TypeScript rules that future API handlers can call. See `proposal.md` and `specs/deal-core/spec.md` for scope and behavior.

## Goals / Non-Goals

**Goals:**
- Keep calculations and state transitions deterministic and independently testable.
- Represent approvals against immutable terms versions.
- Implement the relational models already specified in `docs/schema.md` and provide an initial migration for a newly provisioned PostgreSQL database.
- Return typed failures for invalid inputs and transitions.

**Non-Goals:**
- Add HTTP routes, authentication, UI, AI calls, or PDF generation.
- Include private buyer budgets or producer minimum prices in the economics input contract.

## Decisions

- Use pure functions over a small deal aggregate so API handlers can apply the result inside a Prisma transaction later.
- Map the 14 documented entities to Prisma models and generate the migration from an empty PostgreSQL schema. Do not apply it to the team's Supabase instance until its owner confirms that database is empty or baselined.
- Keep the economic snapshot internal and expose role-specific projections, preventing the buyer view from containing producer net benefit and the producer view from containing buyer savings.
- Append approvals and terms versions; revisions invalidate prior approvals rather than editing their history.
- Make a rejection a terminal failed outcome for that terms version. A new negotiation must be represented as a new deal rather than reviving a failed record.

## Risks / Trade-offs

- **[The in-memory aggregate does not provide database concurrency protection] →** Persist state with a transaction and optimistic version check when adding API routes.
- **[Floating point inputs can create fractional rupiah] →** Round every monetary output to an integer and validate finite, non-negative inputs.
- **[API serializers could leak the internal snapshot] →** Use role-specific projection functions and cover their exact keys in unit tests.

## Migration Plan

The initial migration is generated offline and checked in. Before applying it to a shared database, its owner must confirm that the target is empty or prepare a migration baseline. Future API persistence should use transactions and map the deal aggregate to `DealRoom`, `OfferVersion`, `EconomicSnapshot`, and `Approval`.
