# 254 — Property Visual States

Lit lanterns glow; broken things look broken.

## Implementation

1. Apply the `looks` from spec 252 when a property changes: emissive glow plus a small point light for `lit` (the light only on `Medium` and `High`), material changes for `wet` and `dirty`, child-node changes for `open` and `broken`; a few drip particles for `wet`.

## Scope Limits

- no global lighting changes (228 handles time of day)

## Check When Done

- lighting the lantern changes its look
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

## Progress

- [x] Implemented and verified on 2026-10-21.
- [x] Typecheck, lint and production build pass.
- Details: [progress record](../../progress/254-property-visuals.md).
