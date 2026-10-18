# 226 — Camera follow

- Spec: [226-camera-follow.md](../feature-specs/15-maps/226-camera-follow.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

Replaces the overview in world-state with a 50-degree north-facing camera following the snapped player start. Three zoom distances, wheel and +/- keys, 1.5 m deadzone, exponential easing and full ground-footprint clamping. Handles wide, portrait and rotated-north bounds. Resize immediately limits distance. Reduced motion reads the live OS preference or ?motion=reduced. Look.setFocus adjusts focus distance and scales lens length with zoom.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

Corner-ray tests independently intersect the actual camera frustum with ground at village edges. Browser captures verify follow, zoom and portrait framing. No player model or camera rotation yet.
