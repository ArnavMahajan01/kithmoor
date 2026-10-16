# 192 — Interactive Mode

Play the sim by typing.

## Implementation

1. Add `--interactive`: pause each game hour and accept commands (`go river`, `talk tom`, `say ...`, `give bread tom`, `wait 60`, `journal`, `accuse mara`).

2. Use `node:readline`.

## Scope Limits

- no fancy parser

## Check When Done

- you can reach a solved ending by hand with a real model
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
