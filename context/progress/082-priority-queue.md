# 082 — Priority Queue

- **Spec:** [082-priority-queue.md](../feature-specs/04-brain/082-priority-queue.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/queue.ts`: `createQueuedBrain(brain, { maxConcurrent })` wraps any `Brain` as a `Brain`. Behind it is `createBrainQueue`, a general queue for any model work (`run(job)`), so embeddings can share it (091).
- Order: priority first (player, near, far, background), then arrival order. `maxConcurrent` defaults to 1. A queued request whose signal aborts before it starts is dropped at once with an `aborted` error and never runs.
- One first-in-first-out line per priority: adding and starting are O(1) (four priorities), and cancelling marks the entry and skips it later.

## Verified

- `queue.test.ts` (17 tests): a `player` request jumps ahead of queued `far` requests, background goes last, first-come-first-served within a priority across 200 jobs, `maxConcurrent`, dropping a cancelled request, and wrapping a brain.
- `npm run check` passes.

## Notes

- A job that throws becomes an `internal` error instead of breaking the queue.
