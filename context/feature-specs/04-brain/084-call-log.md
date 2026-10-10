# 084 — Call Logging

Log every model call for debugging and replay.

## Implementation

1. Create `src/brain/call-log.ts` with a `CallLogger` interface and two implementations: in-memory and JSONL file (Node only, under `runs/<runId>/calls.jsonl`).

2. Each entry: call id, run id, purpose, prompt version, priority, messages, raw output, parsed output, error, latency, tokens.

3. Wrap brains with a logging decorator.

## Scope Limits

- no browser file writing

## Check When Done

- a harness-style test writes and reads back a JSONL line
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
