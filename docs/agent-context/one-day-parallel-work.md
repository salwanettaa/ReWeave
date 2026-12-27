# One-Day Parallel Work Handoff: Alex and Erick

Netta and Kalya are unavailable for one day. Alex and Erick can work in parallel from the current project state; neither task requires Supabase or a business API. Use synthetic fixtures and keep the two scopes in separate files.

## Starting the project

1. Start from the same reviewed feature branch/commit so both people have the current Prisma schema and Deal Core files.
2. Run `npm ci`.
3. Generate the Prisma client with a local placeholder URL; generation does not connect to a database:

   ```powershell
   $env:DATABASE_URL="postgresql://local:local@127.0.0.1:5432/reweave_ci?schema=public"
   npm run db:generate
   ```

4. Do not edit `prisma/schema.prisma`, migration files, `src/lib/engine/deal-core.ts`, `package.json`, or the lockfile in these tasks. Send any needed contract changes to Netta as a note in the PR.

## Alex — app shell, dashboard, and Deal Room presentation

### Own these paths

- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/deals/**`
- `src/components/layout/**`
- `src/components/dashboard/**`
- `src/components/deals/**`

Avoid `src/app/listings/**` and `src/components/listings/**`; those belong to Erick.

### Deliver in this work session

1. Replace the placeholder home page with a responsive ReWeave workspace shell and dashboard.
2. Add the four navigation links: Dashboard, Material Requirements, Upload Waste & Listings, and Deal Rooms. Unimplemented routes may display a clear “coming next” state.
3. Add a visible synthetic-data banner and provenance labels beside demo metrics.
4. Build a Deal Room presentation using local synthetic fixtures: terms, status, deterministic economic breakdown, tool log placeholder, and buyer/producer approval states. Keep this UI-only; do not imply the placeholder log came from a real AI call.
5. Use `projectEconomicSnapshot` from `src/lib/engine/deal-core.ts` for fixture projections, or clearly label any visual-only values as synthetic. Never render the other party's private economic projection.

### Acceptance checks

- Shell and dashboard work at desktop and narrow widths without horizontal overflow.
- Navigation and demo account selector have visible, understandable interactions even before API routes exist.
- Every financial demo number is labeled synthetic/estimated; buyer and producer views do not show each other's private metrics.
- `npm run lint`, `npm run typecheck`, and `npm run build` pass.

## Erick — Producer listing and document review flow

### Own these paths

- `src/app/listings/**`
- `src/components/listings/**`
- `src/lib/documents/**`
- `public/samples/**`
- `tests/unit/listings-*.test.ts`

Avoid `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/deals/**`, `src/components/layout/**`, and `src/components/dashboard/**`; those belong to Alex.

### Deliver in this work session

1. Add synthetic Sample A and Sample B CSV files under `public/samples/` matching the scenarios in `docs/schema.md`.
2. Build the `/listings` page with sample loading, CSV upload/manual fallback, extraction review, confidence labels, and explicit Confirm & Activate behavior.
3. Keep listing state local to the page for now: `DRAFT → NEEDS_REVIEW → ACTIVE`. Do not call a nonexistent API or write directly to Supabase.
4. If time permits, implement a small CSV-to-draft parser in `src/lib/documents/` and test valid input, malformed input, and manual correction. Keep AI extraction behind an interface; do not use an API key or claim live model output in the demo.
5. Ensure matching actions remain disabled until a listing is confirmed active.

### Acceptance checks

- Sample A loads a synthetic 500 kg cotton/polyester listing; Sample B shows a contaminated/needs-review example.
- Extracted fields are editable before confirmation; uncertain fields visibly require human review.
- Upload/parse errors leave a usable manual-entry path.
- No private asking price appears in Buyer-facing components, logs, or fixture responses.
- `npm run lint`, `npm run typecheck`, and `npm run build` pass.

## Coordination and handoff

- Work on separate branches named `alex/ui-shell-deal-room` and `erick/producer-listing-review`.
- Each PR should list the exact files owned, screenshots or a short screen recording, checks run, and any API/schema assumptions.
- Do not merge one person's branch into the other person's branch during the day. Netta can integrate both after returning and reviewing their diffs.
- Before recording the competition demo, replace UI-only placeholders with real API/agent results and verify the actual approval flow.
