# 206 — Worker Error Handling

- **Spec:** [206-worker-errors.md](../feature-specs/13-worker-bridge/206-worker-errors.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- In the worker: a message that fails validation or a handler that throws → `error { message, stopped: false }`. A step that throws (a command or the tick) is reported and the loop keeps going; after `MAX_FAILED_STEPS` (3) failed steps with no tick getting through, the loop pauses itself and says so (`stopped: true`); `resume` tries again. A round of model work that throws is reported and every villager it left thinking is cleared (`finishThinking(…, false)`). `sim-worker.ts` reports uncaught errors and unhandled rejections the same way. Everything is logged through `createLogger("bridge")`.
- On the main thread: the client logs every `error` and passes it to `onError` listeners; it also reports a worker that can't load (`onerror`, rejecting `start`) and a message it can't read (`onmessageerror`).

## Verified

- A thrown test error is reported and the loop continues: `worker-host.test.ts` makes the first tick throw; exactly one `error` arrives with `stopped: false` and the clock keeps moving. A tick that always throws gives 3 errors, the last with `stopped: true`. A brain that throws reports `brain bug` and leaves nobody thinking.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- The toast comes with the UI phases. No crash reporting service (scope limit). No silent-worker watchdog yet (follow-up).
- The first version reset the failure count on every step, including steps that didn't tick, so three failing ticks were never "in a row"; the test caught it.
