# 354 — Adaptive Time Scale

Spec: [354](../feature-specs/28-performance/354-adaptive-time.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Added runtime real-wait map, graph-near classification and configurable positive wait threshold/default5s with floor0.5. Worker applies effective speed to accumulated game time; snapshots distinguish requestedSpeed/adaptiveTimeScale from renderer speed. Selected HUD speed remains the choice and explicit pause remains separate. Completed/far waits release slowdown; restore resets observations. Live demo slow parameter labels an actual9s scripted decision delay for browser/video checks.

## Verified

Typecheck/lint pass;301files/2389tests pass. Held-brain worker verifies1minute over20slowsteps vs2afterrecovery, snapshots0.5→1 andpausedfalse. Tests cover far waits, approaching a delayed NPC, completion/reset/floor and HUD selection. Actual3D browser observes slowdownat06:05 and recovery06:07,zeroerrors. Screenshot review caught overlap with Overheard then speed controls; final CSS specificity/placement fixes it. Final browser asserts hint belowviewportmidline and no Overheard intersection; inspected padded final image /tmp/npc354-slow.png. CSS-only placement followup does not alter tested clock behavior.
