# 353 — Night-Time Batch Work

Spec: [353](../feature-specs/28-performance/353-night-batching.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Background orchestrator gates heavy reflection/importance batches to00:00 inclusive–05:00 exclusive or sleepTransition:true. Existing low-level runners remain callable. Pending jobs/unscored memories wait; vector pruning and claim checking remain available during daytime. An admitted group can finish after the window. Explicit sleep-transition path completes pending reflections, ready for the phase31 inn-bed/fade flow; no loading screen or bed UI added in this spec.

## Verified

Typecheck/lint pass;300files/2386tests pass. Tests verify noon/05:00 leave jobs pending with no heavy model calls, midnight admits them, explicit sleep override completes them, and daytime factual speech still yields a claim-only call. Existing multi-day memory tests pass. Same-seed3day mock239→288calls,zero fallbacks/stalls,clues0/4→2/4,one hallucinated claim caught; changed timing alters scripted trajectory, no quality claim. Run1a6399/replay73482d reproduce hash015a1bb600b136. Corrected six require-await callbacks inherited from352; final combined lint/tests green.
