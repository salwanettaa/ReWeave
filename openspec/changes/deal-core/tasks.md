# Tasks

## 1. Economic rules

- [x] 1.1 Implement validated deterministic economics and role projections; verify with `npm run test:unit`.
- [x] 1.2 Cover valid, missing-comparison, invalid-input, and privacy projection cases; verify the deal-core unit test file passes.

## 2. Terms and approvals

- [x] 2.1 Implement immutable terms versioning and dual-approval transitions; verify current-version and terminal-state cases with unit tests.
- [x] 2.2 Cover revision invalidation, both approvals, rejection, stale version, outsider, and duplicate decisions; verify the deal-core unit test file passes.

## 3. Team integration

- [x] 3.1 Write the other-agent handoff contract with ownership, data shapes, and API integration points; verify it matches exported function types.
- [x] 3.2 Run lint, typecheck, unit tests, and production build; verify all commands exit successfully.
- [x] 3.3 Implement the 14 documented Prisma models and initial migration; verify schema validation, client generation, and offline migration diff.
- [x] 3.4 Document Supabase handoff and safe migration preconditions; verify setup instructions use the committed migration.
