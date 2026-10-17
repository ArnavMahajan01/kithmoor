# 203 — Render Snapshot View

- **Spec:** [203-snapshot-view.md](../feature-specs/13-worker-bridge/203-snapshot-view.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- `src/bridge/render-snapshot.ts`: `RenderSnapshotSchema` and `buildRenderSnapshot(world, { speed, paused })`: time, speed, paused; every villager (place, activity, walk in progress with its arrival time, `thinking`, `talking`); every thing anyone could see (`visibleObjectsAt` per place, so hidden things and things in closed containers are out) with its placement and only `VISUAL_PROPERTIES` (open, lit, wet, broken, dirty); the player (place, activity, walk, inventory, conversation); the outcome.
- The host sends it every 250 ms of steps (4 Hz), and at once on `pause`, `resume` and `requestSnapshot`.

## Verified

- `render-snapshot.test.ts`: matches its schema; **under 20 KB in the starter world** (about 1.4 KB: 1431 bytes at the start, 1450 later in the browser); no memories, knowledge, secrets, relationships, thoughts or goals; thinking flags; hidden things left out; only visual properties.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- Carried things of villagers are left out (perception doesn't show them either); the player's inventory is in the player part.
