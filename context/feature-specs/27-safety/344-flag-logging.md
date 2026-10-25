# 344 — Flag Logging

Track filter hits.

## Implementation

1. Count blocked inputs/outputs per category in world counters; include in harness reports.

## Scope Limits

- no telemetry upload

## Check When Done

- counts appear in report.json
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
