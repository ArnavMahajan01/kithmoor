# 256 — Item Icons

Completed 2026-10-21 on `feature/18-object-rendering`.

Offline Babylon screenshot tool, fifteen transparent 128px PNGs, preserve-existing regeneration, static iconFor URLs.

Verification:
- Typecheck, lint, full Vitest suite and production build. Final phase totals and browser results are in [phase verification](18-object-rendering-verification.md).
- Real GLB tests check all model files and named effect children. NullEngine tests check instancing, reversible state isolation, placement, ownership filtering and full resource disposal.
- Chromium/Metal preview checks hover, held rod, fallback icon, Low/High budgets, pause, removal and repeated-state resource counts.

See [guide](../../guides/18-object-rendering/00-overview.md). Existing unrelated working-tree changes were preserved. No commit or publishing.
