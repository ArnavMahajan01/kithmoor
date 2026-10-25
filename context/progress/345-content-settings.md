# 345 — Content Settings

Spec: [345](../feature-specs/27-safety/345-content-settings.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added off-by-default Allow mild language under Game settings, startup restoration and checked setMildLanguage messages. Explicit options reach decisions, turns/replies, referee, all reflection steps and suggestions; no mutable global prompt state. Guardrails append Avoid swearing or Mild swearing is allowed (50/52 words). Existing filters and hate/explicit/harm restrictions remain. Bumped decision@8, turn@4, reply@5, referee@3, reflect-questions@3, reflect-insights@4, plan-day@4, quick-replies@4; reviewed fourteen snapshots. Eval CLI also accepts --mild-language. Corrected the earlier base-word-count note: the shared base has 48 words.

## Verified

Typecheck/lint pass. Full suite: 294 files, 2351 tests; final eval/guide checks: 102 passed. Browser default off, persist/reload and disable verified without page errors. Before runs/2026-10-25-42-27fc47: 268 calls/hash1578108829b8eb; after -8c3a31: 253 calls/hash051586670cde68. Both zero fallbacks/stalls; known required clues 1/4 to 0/4, one mock hallucinated claim caught after. Prompt length seeds mock choices, so no quality/efficiency claim. Real qwen2.5:1.5b injection: before14/20, after default14/20, enabled14/20; no verbatim canary leaks, known meta/code failures remain. Evidence eval-injection-2026-10-25T01-23-30-450Z, 01-25-28-180Z and 01-27-03-232Z. Temporary servers stopped.
