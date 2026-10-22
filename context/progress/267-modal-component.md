# 267 — Modal Component

- Spec: [267-modal-component.md](../feature-specs/19-ui-foundation/267-modal-component.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`modal.tsx`: backdrop, `frame-modal` (ink or parchment) with a gem, focus moved in on open, a focus trap (the rule is the plain function `trapTarget`), `Esc` closes, a click on the backdrop closes, focus returns to what had it, the game's keys are blocked while it is open (`ui.modalDepth`). Opens with a stepped fade and a 4-unit rise over about 150 ms, none of it under reduced motion.

## Verified

- ✅ Focus is trapped: tests for Tab and Shift+Tab wrap, stray focus pulled back, Escape, backdrop and close-button closing, and focus returning to the opener.
- ✅ In the real game (`?uibench`) holding S while the modal was open changed the view by 0.57, as little as a still view (0.48): the player did not walk. See the 270 record.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Notes

Preact 11 delays a passive effect's cleanup until after the next paint, so the modal uses a layout effect to restore focus and the keys at once.
