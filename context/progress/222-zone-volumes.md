# 222 — Location zones

- Spec: [222-zone-volumes.md](../feature-specs/15-maps/222-zone-volumes.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

Reads rotated zone boxes against content ids. Unknown, duplicate and missing zones throw UnknownZoneError. zoneAt, inZone and zoneMismatches provide coordinate lookup and diagnostics. Layout and legacy GLB tests pass.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

Zones describe rendering coordinates. They do not change simulation locations.
