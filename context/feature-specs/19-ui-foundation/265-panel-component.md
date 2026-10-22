# 265 — Panel Component

Base container for all panels.

## Implementation

1. `src/ui/components/panel.tsx` with `variant: 'ink' | 'parchment'`, drawn with the `frame-ink` / `frame-parchment` classes from 262c (the plain border and radius from `ui-context.md` only as the fallback), an inner shadow, and a soft drop shadow when floating.

## Scope Limits

- no layout

## Check When Done

- both variants render with the art frames, sharp at `--ui-scale` 1 and 1.5, and readable over the 3D scene
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
