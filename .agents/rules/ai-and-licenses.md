---
description: Automatically keep docs/AI_AND_LICENSES.md updated whenever tools, AI models, APIs, or npm/pip libraries are added or used.
---

# Auto-Update AI & Library License Log

Whenever you install a library (`npm install`, `pnpm add`, `yarn add`, etc.), modify `package.json`, add a new external API/AI model, or use a new AI tool/workflow in this repository:

1. If `package.json` exists or changed, run `node scripts/sync-licenses.mjs` so the dependency table in `docs/AI_AND_LICENSES.md` reflects the exact installed versions and licenses.
2. If you integrate a new runtime AI model, external service/API, or development tool not captured by `package.json`, update Section 1, Section 2, and Section 4 of `docs/AI_AND_LICENSES.md` in the same turn.
3. Keep all project documentation files inside `docs/` (do not leave new standalone project `.md` docs at repository root unless explicitly creating `README.md` for submission).
