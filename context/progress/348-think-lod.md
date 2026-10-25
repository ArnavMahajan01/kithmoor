# 348 — Thinking Level of Detail

Spec: [348](../feature-specs/28-performance/348-think-lod.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Added near×1/far×3 configuration and a thinker-selection distance gate that includes completed plans. Near NPCs retain normal sim triggers and player replies use their separate path. Worker/harness runtime maps keep start game times independently of event pruning; stateless tools can derive recent starts from capped events. Approaching reclassifies on the next round. No sim fields, prompts, alternate brain or routine summaries added. Initial empty-plan-only measurement did not reduce calls because the mock returns plans; the final gate fixes that missing path.

## Verified

Typecheck/lint pass. Full suite: 296 files, 2360 tests. Near gaps, far deferral, completed-plan gating, approach release and pruned-event cache tested. Baseline runs/2026-10-25-42-138efb:253 calls/84.3 per day/hash051586670cde68; final -955966:246/82.0/hash04ce326648334a. Both zero fallbacks/stalls and 0/4 required clues. Mock hallucination count1→0 is a changed scripted path, not model-quality evidence. Replay -74eb25 matches exactly. Earlier no-change preliminary run -be367b preserved. Guide/walkthrough and architecture describe the policy and runtime cache restoration behavior.
