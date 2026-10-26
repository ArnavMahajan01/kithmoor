# 381 — Arrival Intro

Spec: [381](../feature-specs/31-game-flow/381-intro-text.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Added optional public ready.premise directly from checked seed. Fresh title-started runs pause their worker and show a short parchment word crawl; Skip is immediate, full text has Begin, reduced motion shows full text at once and screen readers receive the complete paragraph. Continue/manual loads do not repeat it; new runs get a new intro. Disposed-world callbacks cannot resume an old client. Guide/story/scene/walkthrough updated.

## Verified

Typecheck/lint/build and full331 files/2446 tests pass. UI tests cover crawl/skip, accessible full text, reduced motion and modal cleanup. World tests cover pause/resume, stale callbacks and no intro on Continue. Native mock-only browser holds Day1 06:00 during intro, skips into live time, Continue shows0 intros and a fresh seed43 run shows1,0 errors. Parchment screenshot inspected for padding. No local model inference or cutscene animation. Existing chunk warning only.
