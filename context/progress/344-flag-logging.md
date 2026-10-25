# 344 — Flag Logging

Spec: [344](../feature-specs/27-safety/344-flag-logging.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added fixed validated counter keys for input/output categories and a pure recordFilterHit update emitting filter_blocked. Unknown adapter categories become other. Events contain no rejected text and are excluded from NPC observations/perception. Worker observers capture their Running generation and cover input/output/suggestions; abandoned results cannot update restored counters. Harness output hits are collected across private async steps and applied after their returned world, avoiding lost immutable updates. Reports include filterHits maps and remain compatible with older reports.

## Verified

Typecheck/lint/build pass. Full suite: 294 files / 2349 tests; focused counter/decision/harness checks: 25 passed. Pure determinism, no extra NPC memories, checked save schema, worker input counts and both harness directions verified. CLI report runs/2026-10-25-42-7650b2/report.json contains input.explicit=1; matching replay -cfc515 has hash 181421bc3270b7. No forbidden I/O/clocks in sim; existing chunk warning only.

## Final phase audit

Cancelled reply moderation returns an aborted result before publication or filter-hit callbacks, so cancelling is not counted as blocked content. A deferred-check regression covers this edge case.
