# 305 — Inspector as a Game Mechanic

Spec: [305](../feature-specs/23-mind-inspector/305-inspector-game-mode.md)
Status: Done
Date: 2026-10-24

## What was done

UI inspectorAccess setting: always (default), item, off. Off and reserved item mode close/hide the panel, stop requests and disable its key and thought clouds. No item implemented. Item design question recorded in tracker. Phase 26 will persist/expose the setting.

## Verified

Typecheck, lint and build passed. Full suite: 267 files, 2,256 tests passed. Access test verifies closing, blocked keys in off/item modes and re-enabling always mode. The initial test dispatched a key before Preact had installed the restored listener; splitting that into settled user actions fixed the test.
