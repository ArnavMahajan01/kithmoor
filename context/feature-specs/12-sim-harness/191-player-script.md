# 191 — Scripted Player

Automate the player for repeatable tests.

## Implementation

1. Add `--player-script <file>` with a JSON list of timed commands (`{ at: "Day 2 09:00", cmd: {...} }`), including talk + say lines.

2. Add `tools/fixtures/player-ask-everyone.json` that visits each NPC daily and asks about the relic.

## Scope Limits

- no branching logic in scripts

## Check When Done

- scripted run is deterministic with the mock brain
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
