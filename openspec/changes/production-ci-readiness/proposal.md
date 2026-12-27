# Proposal

## Why

The Next.js and Prisma scaffold has no automated merge gates. CI is needed before feature teams add database models, routes, and AI integrations.

## What Changes

- Add pull request and main branch quality, database, smoke, dependency audit, and CodeQL workflows.
- Add tests for current configuration behavior and a live database connectivity check against disposable PostgreSQL.
- Document required branch protection and CI limitations.

## Capabilities

No application capability changes. This change adds development tooling and documentation only, so `skip_specs` is enabled.

## Impact

GitHub Actions, package scripts, CI helper scripts, tests, README, and CI documentation. The Prisma schema and team owned application features are untouched. No npm dependency is added. Vercel deployment is outside this change.
