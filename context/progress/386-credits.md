# 386 — Credits

Spec: [386](../feature-specs/31-game-flow/386-credits.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Added a22-entry credits.ts source list, matching the attribution ledger, with a scrollable padded screen on title and pause. Retained pack directories, nested audio/UI sources and all3 shipped fonts are covered. Icon authors and recoloring notice remain explicit. Title credits retain the static menu behind the dialog and create no simulation worker.

## Verified

Typecheck/lint/build pass. Full340 files/2462 tests pass. Filesystem coverage checks all retained packs/fonts and ledger names/authors. Native title/pause check:23 displayed sections including original work,0 title simulation workers,0 browser errors; first/last entries inspected for spacing. Title UI regression verifies credits opening/closing without starting a run. No model inference.
