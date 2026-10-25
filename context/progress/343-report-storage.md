# 343 — Report Storage

Spec: [343](../feature-specs/27-safety/343-report-storage.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Reports now use their own IndexedDB database. Capture validates and commits before UI success; storage failures retain the form, and corrupt rows block export without altering data. Settings Reports exports versioned JSON. ThinkSuccess exposes the actual logged call ID; code attaches prompt/call provenance to decision-owned say actions and conversation events/turns, and bridge DTOs carry it to the selected report. Legacy/code-authored lines have null provenance; scripted calls have null call IDs. No account, browser identifiers, full prompt/history or journal notes are collected. Replay preserves original call IDs.

## Verified

Typecheck/lint pass. Full suite: 292 files, 2346 tests; the added complete reply/DTO/replay regression and 99 guide/sample checks also pass. Browser report survives reload and exports expected JSON with zero page errors. Failure/invalid/corrupt-storage cases pass. Three-day seed-42 mock: 268 calls, zero fallbacks, hash 1578108829b8eb; replay matches exactly (runs/2026-10-25-42-1f03b4 and -469799). Hash intentionally gains code-owned provenance; old version-1 fixtures still pass. Invariants: no clocks/I/O introduced in sim; timestamps only in reports; model schemas cannot propose provenance.
