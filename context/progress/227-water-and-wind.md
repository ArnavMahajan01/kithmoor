# 227 — Water and wind

- Spec: [227-water-and-wind.md](../feature-specs/15-maps/227-water-and-wind.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

PBR material plugins animate lit river/well ripples, a light UV bank rim and gentle plant bends. Plant/water material copies leave shared building materials rigid. Meadow grass is three tapered crossed blades per thin instance, one draw call and no shadows. Placement is seeded, keeps paths and non-grassy paint clear, reads navigation and terrain height. windGrass is off on Low, 3,000 clumps on Medium and 5,000 on High. Live reduced motion stops decorative animation.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

Material copies, cloned textures, grass buffers and observers are disposed and original materials restored on exit. World cleanup and targeted tests pass. Subtle tree sway does not redraw static shadow silhouettes every frame.

## Recorded cost

Apple M4 Pro, Brave/Chromium using Metal, 1280 × 720, vsync disabled, fixed noon and far camera, no model running. Four-second warm-up after scene readiness, five-second sample. Columns are mean / p95 in milliseconds. Compare the same preset and viewpoint, using `/tools/map-showcase/?ui=0&perf&graphics=<preset>` with and without `&grass=0`.

| Preset | Grass off | Grass on | Clumps on |
|---|---|---|---|
| Low | 3.14 / 4.70 | 2.91 / 4.30 | 0 |
| Medium | 6.35 / 7.90 | 6.12 / 9.00 | 3,000 |
| High | 6.59 / 10.60 | 6.63 / 10.90 | 5,000 |

These short runs include normal browser noise. Low and Medium appearing faster with the switch on is noise, not a speedup claim. The extra High meadow cost is below the resolution of this measurement. These are renderer-only numbers, not a budget proven alongside a local model. Raw measurements are copied into `socials/15-maps/videos/source/grass-frame-times.jsonl` (local ignored media).
