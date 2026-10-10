# 084 — Call Logging

- **Spec:** [084-call-log.md](../feature-specs/04-brain/084-call-log.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/call-log.ts`: the `CallLogEntry` shape (call id, run id, purpose, prompt version, priority, model, messages, raw output, parsed output, error, latency, tokens, attempts) with its Zod schema; the `CallLogger` interface; an in-memory log that keeps the newest 1000 entries; `withCallLog(brain, log, { runId })`, the decorator; and `parseCallLog` for reading `calls.jsonl` text back with line-numbered errors.
- `src/brain/call-log-file.ts`: `createFileCallLog(runId)` appends one JSON line per call to `runs/<runId>/calls.jsonl` (the folder is created on first use; run ids that could escape the folder are refused), and `readCallLogFile(path)`.
- A log that cannot be written produces a warning and never breaks the call.

## Verified

- `call-log.test.ts` (15 tests) and `call-log-file.test.ts` (4 tests): every field for a success, a retry, invalid output and other failures; the file round trip (write a line, read it back); appending to an existing log; refusing unsafe run ids.
- `npm run check` passes.

## Notes

- The Node-only half is its own file (`call-log-file.ts`) instead of living in `call-log.ts` as the spec words it, so the browser build, which imports the rest of `src/brain`, never pulls in `node:fs`. It is deliberately not exported from `src/brain/index.ts`.
- A failed call records zero tokens (the server did not report usage) and, for invalid output, 2 attempts.
