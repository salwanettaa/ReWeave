# Design

## Context

The schema has no models or migrations. The current UI is a static landing page. The configured Prisma 6 line has four live high severity audit findings. Database and AI feature owners have not yet implemented their modules.

## Decisions

- Run locked installs on Node 24, with the production build and HTTP smoke tests after static quality gates.
- Use a PostgreSQL 16 service and a strict local `reweave_ci` URL guard before migration or integration commands. Deploy checked in migrations when they exist; never generate or reset migrations in CI.
- Keep npm audit as a failing high severity gate. Do not suppress findings or upgrade Prisma across major versions without the owner's approval.
- Keep CodeQL as a separate least privilege workflow, and pin all external actions to full commit SHAs. Dependabot will propose updates.
- Test current behavior only. Future business, API, and browser suites follow the corresponding feature PRs; provider calls must be mocked.

## Risks

The initial migration is not yet defined by the schema owner. The current Prisma audit findings block a green audit check. The landing page's Google Fonts require network access during build.
