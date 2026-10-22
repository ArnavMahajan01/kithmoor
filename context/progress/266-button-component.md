# 266 — Button Component

- Spec: [266-button-component.md](../feature-specs/19-ui-foundation/266-button-component.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`button.tsx`: primary (lantern gold), secondary (enamel) and ghost, a disabled state (desaturated), an optional icon, a pressed toggle (`frame-button-pressed`, `aria-pressed`), a hover brighten with a glint sweep, an 80 ms press with a 1-unit offset, a gold focus ring; the motion is off under reduced motion.

## Verified

- ✅ Keyboard focus is visible (the gold `:focus-visible` ring in `components.css`); the buttons are real `<button>` elements, tested for click, disabled and pressed.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.
