# 232 — Player Stays on Walkable Ground

- Spec: [232-player-collision.md](../feature-specs/16-player-movement/232-player-collision.md)
- Status: ✅ Done
- Date: 2026-10-19

## What was done

`Navmesh.moveAlong` uses Recast moveAlongSurface starting at the current polygon and queries the final polygon height. It moves locally along connected polygons, so the closest-point search cannot teleport across blockers or water. Invalid queries preserve the previous position. Capped steps are at most 0.25 m. The controller faces actual displacement and drives animation from actual horizontal speed.

## Verified

`npm run check` passes (225 files, 2,027 tests), and `npm run build` passes. Real village tests repeatedly push toward building/well centres and the river, confirm every result stays walkable, and verify diagonal movement slides along the bank. Controller and navigation tests pass after adjusting facing to actual displacement. No physics engine or NPC pushing.
