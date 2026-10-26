# 385 — Quit to Title

Spec: [385](../feature-specs/31-game-flow/385-quit-to-title.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Added shared confirmation to the pause menu and ending. Save and return awaits durable autosave storage; manual slots remain intact. Cancel retains the run, storage failure stays open, duplicate requests are disabled, and stale completions cannot leave a replacement world. Existing world disposal terminates the simulation worker.

## Verified

Typecheck/lint/build pass. Focused saving/failure/cancel/stale-response tests pass. Initial full suite hit an existing map scatter test5s timeout under concurrent browser/build load; quiet rerun passes339 files/2460 tests in56.86s without test changes. Native two cycles cover cancel, save-and-return, Continue and return-without-save:0 workers at each title and0 browser errors. Confirmation padding visually inspected.
