# 267 — Modal Component

Centered overlay with backdrop.

## Implementation

1. `modal.tsx`: backdrop, focus trap, `Esc` closes, returns focus on close. Drawn with `frame-modal`; opens with a stepped fade and a 4px rise over about 150 ms.

## Scope Limits

- no animations under reduced motion

## Check When Done

- focus is trapped
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
