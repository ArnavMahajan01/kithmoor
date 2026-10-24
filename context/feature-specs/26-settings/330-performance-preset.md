# 330 — Performance Preset

Trade quality for speed.

## Implementation

1. Presets Low/Medium/High change: memories per prompt, think gaps, conversation turn cap, quick replies on/off, and the graphics settings from `src/game/graphics-settings.ts` (render scale, shadow quality, grass density, post-processing, point lights). The GPU is shared with the local model, so `Low` is the default when the model runs on the same machine.

## Scope Limits

- no per-value UI

## Check When Done

- preset values reach the worker and the renderer
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
