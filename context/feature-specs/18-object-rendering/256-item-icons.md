# 256 — Item Icons

Icons for inventory and UI.

## Implementation

1. A dev tool (`npm run icons`) renders every object model to a small PNG with a fixed light and camera (Babylon's render-target screenshot), recoloured to the palette, into `assets/art/icons/`; hand-made icons can replace any of them.

2. Expose `iconFor(objectId)` to the UI via a static URL map.

## Scope Limits

- no animated icons

## Check When Done

- every starter object has an icon
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

## Progress

- [x] Implemented and verified on 2026-10-21.
- [x] Typecheck, lint and production build pass.
- Details: [progress record](../../progress/256-item-icons.md).
