# 248 — Activity Icons

Show long actions (fishing, sleeping).

## Implementation

1. Map activity labels to small icons via a lookup table in content; unknown → no icon. The icon shows in the bubble layer above the head, next to any animation the model plays for it.

## Scope Limits

- no new animations

## Check When Done

- sleeping villager shows a z icon
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
