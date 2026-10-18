# 220p — Prefabs

Save a set of things once and place it many times: a cottage with its fence, flower bed and woodpile.

## Implementation

1. Save a selection as a prefab: models, scatter and optional markers, with positions relative to a pivot. It goes to `assets/models/prefabs/<name>.json` and shows in the asset browser with a thumbnail.

2. A placed prefab is a linked group. Editing the prefab updates every copy; **Unlink** turns one copy into a normal group to change it alone.

3. Starter prefabs: a cottage yard, a market corner, a riverside fishing spot.

## Scope Limits

- no nested prefab overrides

## Check When Done

- changing a prefab updates all its copies after saving and reloading
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
