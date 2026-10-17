# 210 — Engine and Render Settings

One place for how the game renders.

## Implementation

1. Create `src/game/config.ts`: the clear colour (sky fill from the Meadow palette), hardware scaling (render resolution as a fraction of the window, default 1, lower on weak GPUs), antialiasing, a frame-rate cap option, and tone mapping and exposure for the image-processing step.

2. Create `src/game/graphics-settings.ts`: a typed object of the switchable costs (shadow quality, grass density, post-processing on/off, render scale) with a `Low` / `Medium` / `High` default each. The settings phase (26) will expose them; for now they are constants.

## Scope Limits

- no settings UI
- no post-processing yet (that comes with lighting, spec 220)

## Check When Done

- changing render scale visibly lowers resolution without stretching
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
