# 270 — Text Input

Inputs that pause game controls.

## Implementation

1. `text-input.tsx` sets `focusInText` on focus and clears it on blur.

2. Game input reads this flag (wire the stub from spec 231).

## Scope Limits

- no validation

## Check When Done

- typing "w" in the input doesn't move the player
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
