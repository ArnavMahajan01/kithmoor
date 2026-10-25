# 343 — Report Storage

Keep reports for review.

## Implementation

1. Store reports in IndexedDB with the line, NPC, prompt version, call id, and time.

2. Settings → "Export reports" downloads JSON.

## Scope Limits

- no personal data beyond the line

## Check When Done

- export contains stored reports
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
