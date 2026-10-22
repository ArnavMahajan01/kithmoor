# 266 — Button Component

Enamel button.

## Implementation

1. `button.tsx` with primary/secondary/ghost variants, disabled state, focus ring, optional icon, drawn with `frame-button` (hover brighter with a short glint sweep, `frame-button-pressed` plus a small downward offset while pressed, disabled desaturated). The press eases over about 80 ms, off under reduced motion.

## Scope Limits

- no sounds yet

## Check When Done

- keyboard focus visible
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
