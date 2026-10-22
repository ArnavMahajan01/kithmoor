# 255 — Held Items

See what someone carries.

## Implementation

1. Attach the first held item's model to the actor's hand (a `hand.R` bone or node from the model's name map), scaled down; models without a hand node show a small icon above the head instead.

## Scope Limits

- no full inventory display

## Check When Done

- Tom carrying the rod shows it in his hand
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

## Progress

- [x] Implemented and verified on 2026-10-21.
- [x] Typecheck, lint and production build pass.
- Details: [progress record](../../progress/255-held-item-visual.md).
