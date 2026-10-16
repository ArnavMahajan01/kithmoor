# 188 — Transcript Printer

Readable live output.

## Implementation

1. Print events with `describeEvent` grouped by time, with ANSI colors: thoughts violet, speech white, system teal, rejections red.

2. `--quiet` prints only the day summaries.

3. Mirror plain text to `transcript.txt`.

## Scope Limits

- no TUI framework

## Check When Done

- output matches the example in `Game Plan.md` in spirit
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
