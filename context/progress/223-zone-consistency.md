# 223 — Map/sim consistency

- Spec: [223-zone-consistency.md](../feature-specs/15-maps/223-zone-consistency.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

The consistency test compares zone ids against all starter locations in both village.layout.json and village.glb, including a deliberately missing zone.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

Implementation choice: uses the existing project GLB JSON reader instead of glTF Transform as a library, which is not installed. This avoids a dependency just to read node names.
