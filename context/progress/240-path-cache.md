# 240 — Path Cache

- Spec: [240-path-cache.md](../feature-specs/17-npc-rendering/240-path-cache.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`src/game/map/path-cache.ts`: `createPathCache` keeps paths by `(from, to)` spot names (`between`); `fromPoint` paths from the closest walkable point to a spot and is never cached; `stats` counts computed and reused paths.

## Verified

- ✅ A repeated walk between the same anchors reuses the cached path: `path-cache.test.ts` (same object, one navmesh question) and `npc-move-sync.test.ts` (a second square→well walk asks the navmesh nothing).
- ✅ Starting away from an anchor paths from the closest walkable point and isn't cached (`path-cache.test.ts`).
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).
