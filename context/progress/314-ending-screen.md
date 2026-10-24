# 314 — Ending Screen

Spec: [314](../feature-specs/24-journal/314-ending-screen.md)
Status: Done
Date: 2026-10-24

## What was done

A final outcome alone exposes the code-built ending summary and days/clues/player-discovered-lies stats. The UI closes other panels, pauses once and opens a non-dismissable full-screen parchment screen. New Game/Title intents reach the world through a main-thread port. The title menu remains phase 31; the existing title state is the transition target. No cutscene or model-generated ending.

## Verified

Typecheck, lint and production build pass. Full suite: 2,270 tests passed. Two focused tests additionally verify no ending for open/suspected cases, code truth after a final wrong accusation, one pause across fresh snapshots, blocked dismissal and both game-flow intents. Met/visited journal invariants added for future external save validation.
