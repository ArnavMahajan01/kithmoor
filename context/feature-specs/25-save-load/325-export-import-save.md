# 325 — Export and Import Saves

Move saves between devices or share bug reports.

## Implementation

1. Export a slot as a `.json` download; import validates then writes a slot.

## Scope Limits

- no cloud

## Check When Done

- exported save imports cleanly
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
