# 271 — Tooltip, Chip, and Slot

- Spec: [271-tooltip-chip-slot.md](../feature-specs/19-ui-foundation/271-tooltip-chip-slot.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`tooltip.tsx` (an `ink` tooltip in the reading font on hover and focus, `Esc` closes, `aria-describedby`, an optional held-open `open`), `chip.tsx` (`frame-chip`, ink or parchment; a button with a click handler, a label without one) and `slot.tsx` (`frame-slot`, an icon sharp at any scale, a count, hover and focus highlight, a pop-in when an item arrives, none under reduced motion).

## Verified

- ✅ All three render in the dev preview (screenshots inspected).
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Notes

A tooltip has no positioning engine: it sits on one side of its wrapper, so keep it for short labels away from screen edges.
