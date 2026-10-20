# 244 — Bubble Base

- Spec: [244-bubble-base.md](../feature-specs/17-npc-rendering/244-bubble-base.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`src/game/bubbles/bubble-layer.ts`: an HTML layer over the canvas; pinned elements are projected every frame with the active camera, converted to CSS pixels, hidden behind the camera or more than 80 px off screen, and shrunk with distance (full size at 40 m, 0.75–1.1). `villager-bubbles.ts` pins a head row (1.85 m) and a feet label per villager. `bubbles.css` uses the `ui-context.md` token names with fallback values. No layer in Node tests.

## Verified

- ✅ A bubble follows its villager as the camera moves: in the browser Tom's thinking pill stayed centred over his projected head at all three zoom steps and when the camera panned (head 422,167 → 544,280; pill 400,149 → 519,260), and shrank with distance (53 → 44 → 36 px wide).
- ✅ Placement unit tests (`onScreen`, `distanceScale`).
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).
