# 139 — Opinion of the Player

- **Spec:** [139-player-opinion.md](../feature-specs/07-memory/139-player-opinion.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- The player is a relationship target from day 1, as a stranger (`PLAYER_START_RELATIONSHIP`).
- `NpcState.opinionOfPlayer` (empty at start), refreshed every night by plan-day; `setOpinionOfPlayer` (≤ 160 characters). If reflection fails, the villager's note on the player is used, so there is always one after the first night.

## Verified

- `mind-memory.test.ts`: after day 1 every villager has an opinion of the player (spec check), plus a model-scored reflection, a finished job and the new goals; the run replays exactly from its call log. `reflect.test.ts`: the fallback after a failed step.
- `npm run check` passes (125 test files, 1,425 tests), `npm run format:check` and `npm run build` pass.

## Notes

- Nothing shows it yet; the Mind Inspector (phase 23) will.
