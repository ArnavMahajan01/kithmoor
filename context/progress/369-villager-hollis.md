# 369 — Villager: Hollis

Spec: [369](../feature-specs/30-full-cast/369-villager-hollis.md)
Status: Implemented; real-model behavior evaluation deferred by author
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Added Hollis to composed cast with farmhouse home, practical harvest concerns, seed/crop goals, four daily habits, green model tint and0.95 blip pitch. Loan-to-Tom hook reserved for the seed; existing villagers unchanged. Updated guide/story/scene/walkthrough. Corrected the Bram type example to use the branded BRAM constant after typecheck caught a raw-string comparison.

## Verified

Typecheck/lint pass. Full319 files/2424 tests pass. Three-day offline expanded-cast mock1947 events, hash0fbff38e873449, /tmp/npc369-mock.json. Profile/home/routine/voice checks pass. Pure sim/data/import invariants unchanged. Real-model believable routine evaluation remains deferred by author; no local inference.
