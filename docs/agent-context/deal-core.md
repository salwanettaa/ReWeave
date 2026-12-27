# Agent Context: Deal Core Integration

This document is the handoff contract for the Deal Core slice. Read it before implementing routes or UI that touch deal terms, economics, or approvals.

## What exists

`prisma/schema.prisma` defines the project data models and `prisma/migrations/20261228000000_initial_schema/migration.sql` is the initial migration. `src/lib/engine/deal-core.ts` contains pure, typed functions for economic calculations, participant-safe economic projections, immutable terms versions, and dual approval. Deal HTTP routes are not implemented yet.

## Ownership

- **Netta:** own `src/lib/engine/deal-core.ts`, deal API/service integration, and review of changes to shared deal contracts.
- **Alex:** own Deal Room UI. Consume the response shapes below; do not calculate money or write directly to Prisma.
- **Kalya:** own Buyer requirement flow and shared Supabase connection. Confirm the target database is empty or baseline it before applying the initial migration. Provide comparison-cost and acceptance scenarios; do not add the Buyer's private maximum price to deal terms or public response.
- **Erick:** own Producer listing/extraction flow. Convert confirmed listing data into offer inputs; never send producer's private minimum price to the Buyer, UI, or tool logs.

## Core functions

- `calculateDealEconomics(input)` accepts `quantityKg`, `unitPrice`, logistics rate and minimum, processing cost, optional comparable alternative unit cost, producer preparation cost, and disposal cost saved. It returns an internal `EconomicSnapshot` with integer currency values.
- `projectEconomicSnapshot(snapshot, "BUYER" | "PRODUCER")` returns only the fields allowed for that participant.
- `createDealCoreState(buyerCompanyId, producerCompanyId)` starts at version 0 in `NEGOTIATING`.
- `appendTermsVersion(state, terms)` appends `currentTermsVersion + 1`, invalidates earlier approvals, and sets `PENDING_APPROVAL`.
- `recordDealApproval(state, { companyId, termsVersion, decision })` accepts only the two deal companies and current version. The deal becomes `EXECUTED` only after both approve; rejection makes it `FAILED`.

## Proposed route contract (not implemented yet)

- `POST /api/deals`: accept `{ listingId, requirementId }`. Resolve companies and private source fields on the server, then create the deal.
- `POST /api/deals/[id]/offers`: accept public terms `{ unitPrice, quantityKg, processingCost, qualityTerms, deliveryTerms }`. Load tariff and private producer economics from the database server-side, calculate the snapshot, append a terms version, and invalidate prior approvals in one Prisma transaction.
- `POST /api/deals/[id]/approvals`: accept `{ termsVersion, decision, note? }`. Derive the active company from server-side demo context; never trust a company ID from the request body. Persist the approval and state transition atomically.
- `GET /api/deals/[id]`: return terms, the viewer's `projectEconomicSnapshot` result, and current-version approval state. Never return `asking_price_private`, `max_price_private`, or the other party's private economic projection.

## Integration rules

1. Calculate economics on the server from database-backed source values; never accept computed totals from the browser or an LLM.
2. Persist every terms revision as a new `OfferVersion`; persist an `EconomicSnapshot` for the same `termsVersion`.
3. When terms change, invalidate every old approval in the same transaction as the new version.
4. Use optimistic concurrency or a database transaction so two approvals cannot race into an invalid state.
5. Keep all demo data synthetic. Run the deal-core unit tests before changing its public types.

## Database setup handoff

The schema and initial migration were authored without connecting to Supabase. Kalya should first confirm whether the shared database already has tables or migration history. For an empty database, set `DATABASE_URL` in a local `.env` (never commit it), then run `npm run db:validate`, `npm run db:generate`, and `npm run db:migrate:deploy`. If it is not empty, stop and agree on a baseline before applying the initial migration.

## Example calculation

For 100 kg at Rp8,000/kg, Rp20,000 minimum logistics, Rp100,000 processing, and Rp10,000/kg comparable supplier cost, the core returns Rp920,000 landed cost and Rp80,000 estimated savings. Producer net benefit is projected only to the Producer.
