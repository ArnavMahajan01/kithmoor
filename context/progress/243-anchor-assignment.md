# 243 — Anchor Assignment

- Spec: [243-anchor-assignment.md](../feature-specs/17-npc-rendering/243-anchor-assignment.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`src/game/actors/anchor-assignment.ts`: `assignAnchors` gives the villagers at (or walking to) a place its anchors in id order, wrapping when there are more villagers than anchors. The move sync re-assigns on every snapshot and event batch; a standing villager whose anchor changed steps over at 1.4 m/s (at most 4 s; placed at once while paused). Standing villagers face their anchor's `facing` or the place's middle; conversation partners (from `conversation_started` until `conversation_ended` or the snapshot says they stopped) face each other.

## Verified

- ✅/note on "no overlapping villagers at the tavern": the tavern is indoors, so since 250 villagers there stand hidden at its door. Without 250 they would stand on its two doorstep anchors, and a third would share anchor 1 (wrap). Distinct anchors are checked outdoors: unit tests (same anchors whatever the arrival order, per place, wrapping), move-sync tests (three on the square at x = 0, 2, 4; facing; partners face each other), and in the browser all three staged on the square stood at three different anchors.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).
