# 271 — Tooltip, Chip, and Slot

Small primitives used by several panels.

## Implementation

1. `tooltip.tsx`, `chip.tsx` (quick replies, tags), `slot.tsx` (inventory cell with icon and count), drawn with `frame-chip` and `frame-slot` from 262c. A slot shows its icon sharp at any UI scale, highlights on hover and focus, and a filled slot pops in when an item arrives (off under reduced motion). Tooltips use the `ink` frame and the reading font.

## Scope Limits

- no drag and drop

## Check When Done

- all three render in a dev preview
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
