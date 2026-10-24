# 320 — Load into the Worker

Date: 2026-10-24
Status: Done
Branch: feature/25-save-load

The main-thread client reads a stored slot and sends load JSON. The worker validates the entire envelope before replacing state. A failure returns loadFailed and preserves the running world. Success aborts the old generation, uses a new WorldRef, restores RNG words without advancing, clears transient thinking/reply flags and UI caches, resets delivery cursors, and publishes loaded plus a fresh paused snapshot. Old asynchronous model results cannot write or publish into the new generation. Optional embedding vectors restore into a matching cache, or remain retained for subsequent saves if the runtime has no embedder. A cache model mismatch fails before the swap.

The explicit loaded notification resets the render clock (ordinary snapshots remain monotonic), movement/path/speech caches and journal drafts. NPC walk progress is reconstructed from saved route duration, independent of capped start events. All starting anchors are assigned together before any loaded walker advances. Object/held-item models consume the fresh snapshot. Player coordinates are renderer-owned and are not in WorldState: the player returns to an authored anchor in the saved named location. Sub-minute interpolation and unsaved exact physical coordinates are not promised. The worker remains paused until the caller resumes.

## Verification

Typecheck, lint and full suite after the anchor correction pass: 275 files, 2,294 tests. Tests cover whole-world restore, corrupt load preserving the old world, pending thinking clear, late model completion publishing no stale snapshots, selected-slot client loading, cache model rejection, clock rewind, zone synchronization and single/multiple loaded walkers. A production build passed during this implementation, retaining the existing Babylon chunk warning.

Two full 3D Brave-browser checks used isolated temporary databases and had no page errors. They saved at Day 1 06:03, advanced the running village, loaded back to 06:03 with the clock paused and thinking flags clear, and observed NPCs reconstructed on their saved routes. The first check revealed the sequential starting-anchor issue, fixed and covered by the multiple-walker regression. Both temporary databases were removed after the checks. No existing game save or video was deleted or replaced. The live demo now has a separate fixture database and save/load capture controls. Guide, architecture and story updated.
