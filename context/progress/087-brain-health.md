# 087 — Brain Health Check

- **Spec:** [087-brain-health.md](../feature-specs/04-brain/087-brain-health.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/health.ts`: `checkBrainHealth(brain)` sends a tiny request (purpose `health`, schema `{ ok: boolean }`, 16 tokens, temperature 0, `player` priority) and returns `{ ok: true, model, latencyMs }` or `{ ok: false, model: null, latencyMs, error }`. It never throws. `describeHealth` makes one readable line.

## Verified

- `health.test.ts` (6 tests): ok with model and latency, the request that is sent, failure as a value, a reply that is not the expected JSON, cancelling.
- `npm run brain:ping` calls it at startup (via `warmUpBrain`), which is the "harness can call it at startup" check until the harness exists.
- `npm run check` passes.
