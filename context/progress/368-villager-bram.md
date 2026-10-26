# 368 — Villager: Bram

Spec: [368](../feature-specs/30-full-cast/368-villager-bram.md)
Status: Implemented; real-model behavior evaluation deferred by author
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Added Bram to the composed cast only. Gruff/fair speech and forge/repair routines, smithy home, ordinary trade goals, prepared woodcutter model with warm muted tint and0.65 blip pitch. Lock-repair/scratch witness hook reserved for seed375. Guide/story/scene/walkthrough and profile type example updated. Starter villagers unchanged.

## Verified

Typecheck/lint pass. Full319 files/2424 tests pass. Three-day expanded-cast offline mock completes; /tmp/npc368-mock.json records hash and cast. Profile/home/routine/voice checks pass. Pure sim/data/import invariants unchanged. Believable model behavior remains deferred by author until external GPU is available; no local inference.
