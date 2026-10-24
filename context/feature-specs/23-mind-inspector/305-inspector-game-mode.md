# 305 — Inspector as a Game Mechanic

Decide how players get access.

## Implementation

1. Add a setting `inspectorAccess: 'always' | 'item' | 'off'` (default `always` for now).

2. Add an open question in the tracker about the "read minds" item design.

## Scope Limits

- no item implementation

## Check When Done

- setting hides the panel when `off`
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
