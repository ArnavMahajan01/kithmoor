# 270 — Text Input

- Spec: [270-text-input-component.md](../feature-specs/19-ui-foundation/270-text-input-component.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`text-input.tsx`: single-line or multi-line field that sets `focusInText` on focus and clears it on blur (and if it disappears while focused); `Esc` gives focus back to the game; `Enter` submits a single-line field. The game side is wired: the world state passes the movement input a `textFocused` hook that reads `inputBlocked()` (a focused field or an open modal) and any other text entry.

## Verified

- ✅ Typing "w" in the input does not move the player: `movement-text-focus.test.tsx` drives the real `createMovementInput` with the real `TextInput` (W is ignored while the field has focus and works again after blur; also while a modal is open).
- ✅ In the real game in Brave (`?uibench`, the development test bench, 1280 × 720, mean pixel difference of the view before and after): a still view changes by 0.48 on its own; holding W with nothing focused moves the player and the camera follows (15.18); with the bench's text field focused, holding D and typing "wasd wasd" changes the view by 1.24, the text lands in the field and the bench says the overlay keeps the keys; after `Esc` W walks again (17.81); with the modal open, holding S changes the view by 0.57. Nothing moved while a field was focused or a modal was open.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Notes

`Esc` blurring the field is not in the spec; it is how a player gets back to the game without clicking.
