# 252 — Object Model Map

Which model each object uses, and how it looks in each state.

## Implementation

1. Add `modelKey` and an optional `looks` to object content: per property, what changes (`lit: true` → glow and a small point light, `open: true` → a named child node rotated or swapped, `wet: true` → darker, glossier material, `broken: true` → a variant model or a hidden child node).

## Scope Limits

- no rendering

## Check When Done

- schema-validated
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

## Progress

- [x] Implemented and verified on 2026-10-21.
- [x] Typecheck, lint and production build pass.
- Details: [progress record](../../progress/252-object-model-map.md).
