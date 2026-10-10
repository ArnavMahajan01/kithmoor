# 081 — Timeouts

- **Spec:** [081-timeouts.md](../feature-specs/04-brain/081-timeouts.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/timeouts.ts`: `DEFAULT_TIMEOUT_MS` (20 seconds), `resolveTimeoutMs(priority, overrides)` for per-priority limits, and `combineSignals(callerSignal, ms)` which joins the caller's `AbortSignal` with `AbortSignal.timeout` using `AbortSignal.any`.
- The adapter base gives **each model call** its own combined signal, so a retry gets a fresh timeout. Whether it was a timeout or a cancel is read from the signal's reason (`abortError`), so the right error comes back. Waiting in the queue is not counted.
- Limits are passed as `timeoutsMs` to `createOllamaBrain` / `createBrain`.

## Verified

- `timeouts.test.ts` (6 tests) and the timeout tests in `adapter-base.test.ts` and `ollama.test.ts`: a stubbed slow `fetch` returns a `timeout` error, per-priority limits work, and a cancel is reported as `aborted`.
- `fake-ollama.test.ts` times out a genuinely slow local server in under 300 ms with a 50 ms limit.
- `npm run check` passes.
