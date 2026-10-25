# 349 — Offscreen Routine Mode

Spec: [349](../feature-specs/28-performance/349-offscreen-summary.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

When more than four far requests wait, distant unpinned NPCs can start a checked 30-minute routine activity and short code-authored observation tied to its waited event. Pinned goals are conservatively protected. Admission checks happen before preparation and immediately before a decision call, covering congestion created by the current batch. Routine activity applies through the live WorldRef without waiting for other model answers; no model summary, Brain response or call ID is fabricated. Worker/harness use actual queue stats. Reports record initial/prepared admissions separately so replay does not depend on server speed; replay still enforces distance/pinned eligibility.

## Verified

Typecheck/lint pass. Full suite:297 files/2364 tests. Actual held queue verifies continued ticks, protected mystery work and player/near service. Eight-NPC test fills the real queue during preparation, skips decision calls and reproduces the exact hash from recorded admissions. Harness regression records/replays initial admissions. Protected starter mystery remains246 calls/hash04ce326648334a in runs/2026-10-25-42-d9b381, matching the 348 baseline; CLI replay also matches. Routine memories record starting activity rather than claiming an interrupted interval completed. No sim behavior, prompt wording or response schema change.
