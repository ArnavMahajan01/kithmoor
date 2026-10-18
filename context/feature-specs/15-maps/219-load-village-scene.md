# 219 — Load the Village Scene

Show the village.

## Implementation

1. Load `village.glb` via the manifest into the world state's scene, in `src/game/map/load-village.ts`.

2. Split the loaded nodes: scenery is shown; `zone:`, `spawn:`, `anchor:`, `point:`, `slot:`, `door:`, `nav:` and `block:` nodes are hidden and handed to the specs that read them.

3. Freeze what never moves (`freezeWorldMatrix`, static materials) to keep frames cheap.

## Scope Limits

- no navmesh yet

## Check When Done

- the village renders under a fixed overview camera
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
