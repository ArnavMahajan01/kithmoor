# 075 — Mock Brain

- **Spec:** [075-mock-brain.md](../feature-specs/04-brain/075-mock-brain.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/adapters/mock.ts`: `createMockBrain(source)`. The source is either a script (purpose → queue of replies, used in order) or a handler function. A reply is an object (sent as JSON); `mockRaw(text)` sends exact text for invalid JSON, code fences and chatter; `mockFailure(error)` simulates a failed call.
- It goes through the same adapter base as a real brain (see 080), so replies are validated against the request's schema and a bad reply triggers the one retry: a bad reply followed by a good one shows the retry working.
- It records every model call (`calls`) and counts what is left (`remaining(purpose)`). Nothing is left in the caller's script array. No network.

## Verified

- `mock.test.ts` (13 tests): scripting a sequence of decisions, separate queues per purpose, running out of replies, invalid output, bad-then-good, failures, recorded calls, handlers, and identical results for identical scripts.
- `npm run check` passes.

## Notes

- Done together with 080: "validates like a real adapter" needs the adapter base, so that was written first and 075 built on it.
- `BRAIN_PROVIDER=mock` (086) uses a handler that answers only the health check.
