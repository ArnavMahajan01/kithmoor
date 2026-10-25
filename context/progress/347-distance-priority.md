# 347 — Distance-Based Priority

Spec: [347](../feature-specs/28-performance/347-distance-priority.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Added a round-local nearby-location set and constant-time NPC classification: current player location plus one graph edge is near. Mind-loop decisions submit near work first but remain applied in stable NPC ID order through an answer map. Referee calls derive current location priority, NPC conversation rounds pass their speaker priority, and explicit tool overrides remain. Player/background lanes are unchanged. No thinking-gap changes yet. Added the performance guide/story/scene, actual-queue walkthrough and type example; corrected the older call-log guide to describe returned provenance.

## Verified

Typecheck/lint pass. Full suite: 295 files, 2355 tests. Final scene/walkthrough/sample checks:104 passed after removing a duplicate queue unlock. Actual held-job queue shows near=1/far=2 pending and serves near/far/far while finish events remain Elda/Mara/Tom ID order. Same/adjacent/distant classification and player-location changes covered. Existing invariants pass; prompts and sim rules unchanged.
