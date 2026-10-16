# 187 — Run Directory

Each run writes its own folder.

## Implementation

1. Create `runs/<date>-<seed>-<shortid>/` with `config.json`, `calls.jsonl`, `events.jsonl`, `transcript.txt`, `report.json`.

## Scope Limits

- `runs/` is gitignored

## Check When Done

- files exist after a run
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
