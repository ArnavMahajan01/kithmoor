# 225 — Object points

- Spec: [225-object-points.md](../feature-specs/15-maps/225-object-points.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

Reads fixed object points and sorted numbered slots for loose objects. Fixed means the furniture content tag, currently only the reliquary. Missing fixed points and unknown marker ids produce diagnostics. Real map tests and world-state wiring pass.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

The well is scenery, not a second fixed simulation object. Object meshes and lit-state rendering remain later phases.
