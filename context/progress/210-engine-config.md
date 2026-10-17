# 210 — Engine and Render Settings

- **Spec:** [210-engine-config.md](../feature-specs/14-babylon-bootstrap/210-engine-config.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `src/game/config.ts`: `RENDER_CONFIG` (clear colour `#bfe3f5` = Meadow sky fill, antialiasing on, frame cap none, ACES tone mapping, exposure 1, contrast 1.1), `configureEngine` (render scale as hardware scaling level = 1 / scale, `engine.maxFPS`), `configureScene` (clear colour and the image-processing step), `applyRenderScale`, `colorFromHex`.
- `src/game/graphics-settings.ts`: `GraphicsSettings` (shadows `off`–`high`, grass density 0–1, post-processing on/off, render scale 0.25–1), `GRAPHICS_PRESETS` Low / Medium / High, Medium by default (render scale 1, as the spec says), `clampRenderScale`, and `graphicsFromQuery`: in the dev server `?graphics=low|medium|high` and `?scale=` choose them (no settings UI, scope limit).

## Verified

- Render scale lowers resolution without stretching: in the headless browser at `?scale=0.25` the canvas stayed 960 × 600 CSS pixels and the drawing buffer became 240 × 150; the screenshot shows the crate the same size and position, blurrier (`socials/14-babylon-bootstrap/images/render-scale.png`).
- The Inspector shows the scene's tone mapping (ACES), exposure 1 and contrast 1.1.
- Tests: `config.test.ts` (colour, scaling levels 2 / 1 / 4 for scales 0.5 / 1 / 0.1, scene settings), `graphics-settings.test.ts` (presets, clamping, query). `NullEngine` ignores hardware scaling, so the scaling test records the calls on a stub engine.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- No post-processing yet (spec 220). The other settings are read by nothing until their effects exist.
