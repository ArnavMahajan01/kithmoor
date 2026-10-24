# 325 — Export and Import Saves

Spec: [325](../feature-specs/25-save-load/325-export-import-save.md)
Status: Done
Date: 2026-10-25
Branch: feature/25-save-load

## What was done

Valid slots export as JSON downloads. Each manual slot imports a selected JSON file, with migrations and full world validation before the browser transaction replaces it. Invalid or future-version files preserve the existing slot. Import preserves the source saved timestamp and does not automatically load the world. Slot cards show a future-version explanation where applicable. No cloud transfer.

## Verified

Typecheck, lint and production build pass. Full suite: 278 files, 2,302 tests. Client tests cover export/import round trips and rejected overwrites. In a real browser, exported slot 1 imported into slot 2, a version-99 replacement was rejected, and re-exporting slot 2 produced the same bytes. Slot 2 stayed loadable and no page errors occurred. The isolated verification database was removed. Guide updated.
