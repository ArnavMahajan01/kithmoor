# 230 — Player Animations

- Spec: [230-player-animations.md](../feature-specs/16-player-movement/230-player-animations.md)
- Status: ✅ Done
- Date: 2026-10-19

## What was done

`createAnimator` resolves copied animation names through `PLAYER_ANIMATIONS`, runs idle and walk with complementary weights, and fades over 0.2 seconds. Mid-fade reversals retain the current weights. Gait playback scales with actual speed relative to the 2.5 m/s nominal stride. Optional name mappings prepare talk/wave/pick-up without playing emotes. The actor refreshes its animated sun shadows and stops the animator on disposal.

## Verified

`npm run check` passes (223 files, 2,023 tests). `npm run build` passes. Tests cover fade progress, reversal, complementary weights, speed ratio and disposal. Real character integration checks confirm the two playing groups and idle weight. GPU visual checks of the full controller are recorded with the final phase validation.
