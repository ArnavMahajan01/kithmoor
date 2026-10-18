# 220 — Lighting, Shadows and the Look

The sunlit-miniature look from `ui-context.md`.

## Implementation

1. A warm directional sun (`#fff1c9`) and a sky-blue hemisphere fill (`#bfe3f5`); shadows tinted cool, never black.

2. Soft shadows from the sun on actors and props (a shadow generator sized from the graphics settings; cascaded shadows only if needed).

3. A default rendering pipeline: image processing (tone mapping, a little saturation and warmth), gentle bloom on highlights, and a depth-of-field band for the tilt-shift miniature look. Ambient occlusion (SSAO) only on `High`.

4. Every effect follows `graphics-settings.ts` and can be turned off.

## Scope Limits

- no time of day yet (228)

## Check When Done

- the scene matches the colours in `ui-context.md` (sun, fill, shadow tint)
- frame time with everything on and everything off is recorded in the progress record
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
