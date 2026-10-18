# 220 — Lighting, Shadows and the Look

- **Spec:** [220-lighting-and-shadows.md](../feature-specs/15-maps/220-lighting-and-shadows.md)
- **Status:** ✅ Done (the author is to judge the look; changes welcome)
- **Date:** 2026-10-18

## What was done

- `src/game/look/lighting.ts` (`addLighting`, `sunDirection`, `fitShadowFrustum`): a warm `DirectionalLight` sun (`#fff1c9`, intensity 1.4, 48° up at bearing 140°, from the village's measured north) and a `HemisphericLight` sky fill (`#bfe3f5` above, the shadow tint `#2b4566` below, intensity 0.45). Shadows (unless `off`): a `ShadowGenerator` on the sun, 1024 / 2048 / 4096 with PCF low / medium / high, bias 0.0015, normal bias 0.03, no extra darkness (shadows are lit by the sky fill, so they stay cool blue); the shadow camera fitted once by hand around casters and receivers; the map drawn once when the scene is ready. Scenery casts; scenery and the `nav:` ground receive.
- `src/game/look/post-processing.ts` (`addLook`): with post-processing on, a `DefaultRenderingPipeline` (HDR, 4× MSAA): colour curves (saturation +8, warm hue 40° at 8, shadows lifted +12), bloom (threshold 0.82, weight 0.18, kernel 48), depth of field as the tilt-shift band (focus on the village's middle, 1200 mm at f/0.5); the sky colour handed over in linear space and restored on dispose; the depth renderer turned off on dispose. With ambient occlusion on, an `SSAO2RenderingPipeline` at half resolution (16 samples, radius 1.5 m, strength 0.9).
- `src/game/graphics-settings.ts`: new `ambientOcclusion` setting (Low off, Medium off, High on).
- `src/game/config.ts`: tone mapping ACES → Khronos PBR Neutral.
- `src/game/map/load-village.ts`: `scenery` (the meshes that cast shadows) and `freezeMaterials()`; materials are frozen after the lighting, not when the village is added.
- `src/game/states/world-state.ts`: the sun, fill, shadows and look replace phase 14's single hemisphere light; all disposed on exit.
- `src/game/dev/perf.ts` (`logFrameTimes`): `?perf` in the dev page logs frame times after the world has run 4 s (dev only).

## Verified

- The scene matches `ui-context.md`: sun `#fff1c9`, fill `#bfe3f5`, shadow tint `#2b4566` (checked in `lighting.test.ts` and the walkthrough); shadows read as cool blue, not black, in the screenshots (`socials/15-maps/images/village-lit-*.png`, taken in headless Chromium on the real GPU, Apple M4 Pro via Metal).
- Frame time, everything on and everything off (Apple M4 Pro, Chromium with vsync off, 1280 × 720, the village only, no model running), mean / 95th percentile over 5 s:
  - Low with render scale 1 (everything off): 1.38 / 2.80 ms (723 fps)
  - Medium: 2.76 / 4.30 ms (362 fps)
  - High (everything on): 4.23 / 6.60 ms (236 fps)
  - At 2× pixel density the numbers were the same within noise (1.39 / 2.58 / 3.77 ms): at this scene size the GPU isn't limited by pixels.
- `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` pass. Tests: `lighting.test.ts`, `post-processing.test.ts`, updated `world-state.test.ts` (two lights, nothing left after exit), `load-village.test.ts` (materials frozen only by `freezeMaterials`), `graphics-settings.test.ts`.
- Build: Babylon's start-up chunk grew from 231.93 KB to 482.96 KB (56.66 → 110.31 KB gzipped): shadows, the pipeline and SSAO now load at start. App code 124.66 KB (37.84 KB gzipped).

## Problems found while tuning

- The first intensities (sun 2.6, fill 0.75) overexposed these physically based materials: lit and shadowed surfaces both clipped, the greens went neon and the shadows were invisible. Now 1.4 and 0.45.
- With post-processing on, ACES tone-mapped the sky to grey and dulled the palette; switched to PBR Neutral. The sky was still washed out because the pipeline works in linear colour and the clear colour is in gamma space; it is now converted on the way in.
- The tilt-shift did nothing visible at first (220 mm at f/1.1): the camera is about 110 m away, so it takes 1200 mm at f/0.5.
- A test found the depth renderer's texture left behind after the pipeline was disposed; `dispose` now turns it off.
- A detour worth recording: I first read the full-frame screenshots as having no shadows at all and spent time chasing it (hand-fitting the shadow camera, redrawing the map every frame). Cropping the same screenshots showed the shadows had been there all along, just small at the overview distance. The hand-fitted frustum stayed (it avoids Babylon refitting a static scene every frame); the map is drawn once.
- Babylon ignores PCF on its test engine (no WebGL 2), so PCF is checked in the browser only.

## Notes

- Shadows read clearly up close but are subtle at the overview distance; if the author wants them stronger, lower `FILL_INTENSITY` or raise the sun's intensity in `lighting.ts`.
- No time of day (scope limit; 228). The shadow map is drawn once, so moving villagers (242) will need theirs redrawn.
- A possible saving: load the shadow, pipeline and SSAO code only when a setting needs it, to bring the start-up chunk back down (phase 28).
