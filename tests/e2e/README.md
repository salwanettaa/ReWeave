# Browser E2E tests

Run `node tests/e2e/review.mjs 3548` with Chrome and `playwright-core` available to Node. For a temporary install, set `NODE_PATH` to the temporary installation's `node_modules` directory. Use a local production build served on 127.0.0.1 at the supplied port with no database or AI credentials configured.

The test uses the real PDF and CSV parser, mocks workspace, listing, negotiation and approval API responses, then removes the mocks for the synthetic demo and draft download. It requires the no-database demo fallback for the last section. It does not verify database persistence, server authorization or external models. Use a separate isolated seeded database for integration coverage.
