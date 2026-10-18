# 224 — Spawn and anchor points

- Spec: [224-spawn-points.md](../feature-specs/15-maps/224-spawn-points.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

Reads the player start and per-location numbered anchors, with facing. Points snap onto the navmesh, warning above 0.5 m displacement. Missing player start or a location without anchors throws MissingSpawnError. Real map tests cover these cases.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

No actor movement yet. WorldServices.places owns the resulting coordinates.
