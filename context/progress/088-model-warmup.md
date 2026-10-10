# 088 — Model Warm-Up

- **Spec:** [088-model-warmup.md](../feature-specs/04-brain/088-model-warmup.md)
- **Status:** 🟡 Built, needs your Ollama check
- **Date:** 2026-10-10

## What was done

- `warmUp` on the Ollama brain posts the model name and a long `keep_alive` (30 minutes) to Ollama's `/api/generate` with no prompt, which makes Ollama load the model. It has its own 120 second timeout, because loading from disk is slower than a normal call.
- `src/brain/warmup.ts`: `warmUpBrain(brain)` warms up first when the brain can, then runs the health check. For a brain that can't warm up, the health check is the warm-up (its first request loads the model). `createBrain` exposes `warmUp` for Ollama only.

## Verified

- `warmup.test.ts` (6 tests) and `ollama.test.ts`: the warm-up request body, the order (warm-up, then health check), a failed warm-up skipping the health check, cancelling, and brains without a warm-up.
- `npm run brain:ping` warms up before its first real reply (checked against the fake server).
- `npm run check` passes.

## Notes

- The spec's check, "the first real decision is not the slowest call in a harness run", needs a real model and the harness (`12-sim-harness`), neither of which exists yet. Check it then.
- `/v1` requests cannot set `keep_alive`, so the model is unloaded again after Ollama's default 5 minutes of quiet. For long sessions set `OLLAMA_KEEP_ALIVE=30m` on the Ollama server too (written in the `ollama` skill).
