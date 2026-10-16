# 197 — Phase 0 Evaluation Gate

Decide whether the AI core is good enough to build the game on.

## Implementation

1. Run a 10-seed, 30-day batch with the scripted player on the dev model. Record in the tracker:
   - crashes/stalls (target: 0)
   - secret first leaked day (target: median ≥ day 3)
   - solved by script (target: ≥ 7 of 10 by day 20)
   - hallucination rate and % caught as rumors (target: 100% caught)
   - avg decision latency and calls per game day on your machine

2. If a target misses, add an open question and fix before starting `13-worker-bridge`.

## Scope Limits

- no code changes in this spec beyond fixes it reveals

## Check When Done

- results are written in `progress-tracker.md`
