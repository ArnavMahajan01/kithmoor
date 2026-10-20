# 251 — Game Speed Sync

- Spec: [251-game-speed-sync.md](../feature-specs/17-npc-rendering/251-game-speed-sync.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

Walks read the render clock, which follows the snapshots' `speed` and `paused`, so pausing stops walks and a speed change rescales them. `Animator.setTimeScale(0)` while paused freezes every clip mid-step and holds the fades; the walk clip's rate follows ground speed. Door fades and turning hold while paused.

## Verified

- ✅ Pausing stops villagers mid-walk, mid-step: in the browser a walking Elda kept the same position and walk-clip frame for 2 seconds after `pause()` (speed ratio 0, walk weight 1), and went on from there after `resume()`. `villagers.test.ts` checks the same with the real worker; move-sync, clock and animator unit tests cover pause, speed changes and frozen fades.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).

## Notes

Idle, talk and sit play at their normal rate at any game speed (at 60× they would be a blur); only pause stops them. Bubbles keep real reading time. Fixed during the browser check: a step to a new anchor that started while paused never moved (it is now placed at once).
