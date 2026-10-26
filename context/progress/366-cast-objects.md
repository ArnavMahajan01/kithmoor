# 366 — Objects for the Full Cast

Spec: [366](../feature-specs/30-full-cast/366-cast-objects.md)
Status: Done
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Added15 props and5 use rules using existing primitives and closed properties; starter15 assets/content retained. Built original Meadow GLBs, optimized with meshopt while preserving body meshes. Added2 fixed points/blockers and3 loose slots; moved the new market slot clear of its cart. Runtime world, model lookup and map checks use composed content. Updated guide, walkthrough, scene and credits.

## Verified

Typecheck/lint/build pass. Full317 files/2422 tests pass, including real GLB loading, use interactions and Recast anchor routes. map:check0 errors/22 existing informational travel-scale warnings. Native scripted browser visits all6 new areas,0 errors; screenshots inspected. Offline2-day mock160 calls,0 fallbacks/stalls, hash1431de0259f162, runs/2026-10-26-42-95e89d. Initial duplicate cart blocker name corrected; final suite passes. No local model inference. Invariants: pure sim/closed properties/data-only content/import boundaries pass; model/prompt paths unchanged.
