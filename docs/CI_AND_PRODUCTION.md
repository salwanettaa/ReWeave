# CI and merge checks

## What runs

Pull requests targeting `main` and pushes to `main` run the GitHub Actions quality workflow. It installs the lockfile with `npm ci` on Node.js 24, then checks zero-warning ESLint, TypeScript, Prisma schema and client generation, unit tests with coverage, a Next.js production build, and HTTP responses for the homepage, a built static asset, and a 404. A PostgreSQL 16 service deploys checked-in migrations and runs a real query. The `reweave_ci` URL guard prevents test commands from targeting another database.

The separate dependency audit job fails for critical findings and uploads the full npm audit report, including high findings, as an artifact. CodeQL analyzes JavaScript and TypeScript. Test and audit reports are uploaded as artifacts. Dependabot checks npm and GitHub Actions monthly, grouping npm minor and patch updates. Actions are pinned to commit SHAs, use bounded run times and minimal permissions, and cancel superseded runs.

The current UI is a four-screen synthetic demo backed by browser state. Server business routes are being added, but the UI is not yet wired to PostgreSQL. Gemini and Groq are not called by the current demo. Mock providers in future automated tests; CI must not call those APIs.

## Make CI mandatory before merge

In GitHub repository settings, protect `main` with a ruleset or branch protection rule:

1. Require a pull request and the appropriate team review before merge.
2. Require status checks from the **CI** and **CodeQL** workflows. After their first run, select the exact check names shown by GitHub: `Quality and smoke`, `Dependency audit`, and `Analyze JavaScript and TypeScript`.
3. Require the branch to be up to date, resolve conversations, and disable force pushes and bypasses except for designated maintainers.

A workflow triggered by `push` checks a direct commit *after* it lands. Only branch protection can prevent an unchecked direct push or merge. This repository change adds the checks; a maintainer with repository settings access must enable the rule after the feature branch is pushed and the checks appear. A failing audit will block merges if it is required.

## Dependency update policy

The project uses Prisma 7.10.1 with the `prisma-client` generator, `prisma7.config.ts`, and the PostgreSQL driver adapter. Keep `prisma`, `@prisma/client`, and `@prisma/adapter-pg` on the same release. Review Prisma major upgrades as a separate migration. Keep TypeScript and ESLint within the peer ranges of the installed `eslint-config-next` and its plugins. Dependabot checks npm and GitHub Actions monthly; npm minor and patch updates are grouped, while major updates remain separately reviewable. Security alerts should be reviewed as they arrive rather than waiting for the monthly version sweep.

The initial schema migration is checked in. Before applying it to a shared Supabase database, its owner must confirm that the target is empty or prepare an appropriate baseline; do not point a local `db push` at a shared database.

The audit job may report high-severity advisories in Prisma's transitive packages. Review the affected dependency path and available compatible fixes before merging a major ORM update. Keep the report visible and record the decision in the related PR. Critical findings block the check; high findings remain visible in the uploaded report while Prisma's current stable packages lack compatible fixes.

## Local checks

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm run db:validate`, `npm run db:generate`, `npm run test:unit:coverage`, `npm run build`, and `npm run test:smoke`. Prisma validation needs a PostgreSQL-shaped `DATABASE_URL`. For database checks, start a disposable PostgreSQL database named `reweave_ci` with user `reweave_ci` on localhost port 5432, set `DATABASE_URL`, then run `npm run db:migrate:ci` and `npm run test:integration`.

Vercel deployment is configured separately by the team. This change adds no deployment workflow or release step.
