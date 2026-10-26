# 384 — Day Card

Spec: [384](../feature-specs/31-game-flow/384-day-card.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Observe forward snapshot crossings of the clock dawn phase at05:00, including skipped minutes. Share the padded two-second dismissible morning card with completed sleep. Initial snapshots and restored saves establish a baseline; sleep suppresses intermediate dawn cards; leaving clears presentation.

## Verified

Typecheck, lint and build pass. Full338 files/2457 tests pass. Focused tests cover skipped/repeated/backward times, midnight, expiry and dismissal. Native scripted 3D check shows Day2 morning at dawn, expires after2s and reports0 browser errors. No local model inference.
