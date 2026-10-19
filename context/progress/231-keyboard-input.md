# 231 — Keyboard Movement

- Spec: [231-keyboard-input.md](../feature-specs/16-player-movement/231-keyboard-input.md)
- Status: ✅ Done
- Date: 2026-10-19

## What was done

WASD and arrows move in screen axes at 2.5 m/s. Diagonals are normalised and opposing directions cancel. The controller projects camera forward onto the ground and turns the model smoothly along the shortest angle. Long frames are capped at 0.1 seconds. Input clears on blur/focus/visibility changes and UI suspension, and respects text entry and browser modifiers. World exit removes all listeners and frame observers.

## Verified

`npm run check` passes (225 files, 2,026 tests), and `npm run build` passes. Input tests cover aliases, diagonal speed, opposing keys, modifiers, focus, suspension and disposal. Controller tests cover a rotated camera, equal movement distance, smooth turns and stopping. Later collision constrains these same steps.
