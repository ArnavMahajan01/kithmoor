# 221 — Navmesh

- Spec: [221-navmesh.md](../feature-specs/15-maps/221-navmesh.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

Bundled Recast core and generators pinned to 0.43.0, with Babylon V2 navigation. Merges nav surfaces, cuts ground-plan blocker footprints, preserves walkable bridges, and exposes closestPoint, path, isWalkable and a debug mesh. Agent size is converted from metres to voxels. Tests cover open ground, buildings, well, river, all five doors and a bridge crossing.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

Bridge decks cross along their own x axis and must meet banks within 0.3 m. No crowd or dynamic obstacles.
