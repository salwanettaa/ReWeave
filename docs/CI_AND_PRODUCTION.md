# CI and merge checks

## What runs

Pull requests targeting `main` and pushes to `main` run the GitHub Actions quality workflow. It installs the lockfile with `npm ci` on Node.js 24, then checks zero-warning ESLint, TypeScript, Prisma schema and client generation, unit tests with coverage, a Next.js production build, and HTTP responses for the homepage, a built static asset, and a 404. A PostgreSQL 16 service validates checked-in migrations and runs a real query. The `reweave_ci` URL guard prevents test commands from targeting another database. The checked-in initial migration creates the 14 product tables.

The separate dependency audit job fails for high or critical findings. CodeQL analyzes JavaScript and TypeScript. Test and audit reports are uploaded as artifacts. Dependabot opens weekly npm and GitHub Actions update PRs. Actions are pinned to commit SHAs, use bounded run times and minimal permissions, and cancel superseded runs.

The current UI is a four-screen synthetic demo backed by browser state. Server business routes are being added, but the UI is not yet wired to PostgreSQL. Gemini and Groq are not called by the current demo. Mock providers in future automated tests; CI must not call those APIs.

## Make CI mandatory before merge

In GitHub repository settings, protect `main` with a ruleset or branch protection rule:

1. Require a pull request and the appropriate team review before merge.
2. Require status checks from the **CI** and **CodeQL** workflows. After their first run, select the exact check names shown by GitHub: `Quality and smoke`, `Dependency audit`, and `Analyze JavaScript and TypeScript`.
3. Require the branch to be up to date, resolve conversations, and disable force pushes and bypasses except for designated maintainers.

A workflow triggered by `push` checks a direct commit *after* it lands. Only branch protection can prevent an unchecked direct push or merge. This repository change adds the checks; a maintainer with repository settings access must enable the rule after the feature branch is pushed and the checks appear. A failing audit will block merges if it is required.

## Current audit blocker

The live npm audit on 2026-12-27 reports four high findings in `prisma`, `@prisma/config`, `effect` ([GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)), and `deepmerge-ts` ([GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx)). npm proposes a major Prisma upgrade. The Prisma owner should review a compatible fix; CI does not hide these findings or force an ORM upgrade.

## Local checks

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm run db:validate`, `npm run db:generate`, `npm run test:unit:coverage`, `npm run build`, and `npm run test:smoke`. Prisma validation needs a PostgreSQL-shaped `DATABASE_URL`. For database checks, start a disposable PostgreSQL database named `reweave_ci` with user `reweave_ci` on localhost port 5432, set `DATABASE_URL`, then run `npm run db:migrate:ci` and `npm run test:integration`.

Vercel deployment is configured separately by the team. This change adds no deployment workflow or release step.
