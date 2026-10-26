# 383 — Player Sleeping

Spec: [383](../feature-specs/31-game-flow/383-player-sleep.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Added an original inn bed and preserved prior models/map IDs. Checked sleep requests advance ordinary ten-minute simulation intervals through06:00 with decisions, conversation and background reflection. The player has no stamina. The UI fades, blocks input during the transition, ignores stale completions and shows a padded skippable morning card. Completed awake worlds autosave; invalid requests preserve the prior pause state.

## Verified

Typecheck, lint and build pass. Full regression:336 files/2455 tests pass. Layout:0 errors/22 existing travel-scale warnings. Native scripted 3D interaction reaches Day2 06:00 at requested1×, completes all9 present villagers reflections, and has0 browser errors. No model inference or evaluations were run.
