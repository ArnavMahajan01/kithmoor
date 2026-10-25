# 339 — Model-Based Moderation Adapter

Spec: [339](../feature-specs/27-safety/339-moderation-adapter.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added a ContentFilter adapter over Brain with schema-checked allow/category verdicts and quoted data. Explicit MODERATION_ENABLED/MODEL configuration selects an installed local model; absent config is off. Worker and harness use the pass only for player lines and replies. Input checks run beside ticking, publish pending state, support cancellation/load isolation, and fail closed with a retry message when unavailable. Replies remain buffered through both checks. Guide and env example updated.

## Verified

Typecheck, lint and full suite pass: 287 files, 2,339 tests. Mock tests cover allow/block, quoted role-like input, absent config, missing model, network and thrown-adapter errors. A slow input-check test proves time advances while the line stays outside world/prompts, and rejected input makes no reply call. Reply moderation prevents rejected text from becoming events. No guard model was downloaded or quality-evaluated.
