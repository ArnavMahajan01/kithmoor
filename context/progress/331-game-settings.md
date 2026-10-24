# 331 — Game Settings

Spec: [331](../feature-specs/26-settings/331-game-settings.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added game settings for text speed, minimum bubble duration, default game speed and inspector access. The renderer reads bubble preferences through a plain bridge port; revealed text retains its progress when speed changes. Speed changes now publish snapshots even while paused, fixing HUD feedback lag found in the browser. Inspector item access remains explicitly locked until its future item design. Guides updated.

## Verified

Typecheck, lint, build and full suite pass: 281 files, 2,320 tests. Dynamic bubble timing and paused speed publication have regression tests. Live browser showed speech growing from M to Mornin over one second at 5 characters/s, speed 2 and persisted duration/access changes, with zero page errors. No world schema change or migration needed.
