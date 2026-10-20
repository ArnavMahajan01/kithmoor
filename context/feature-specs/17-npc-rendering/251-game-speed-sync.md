# 251 — Game Speed Sync

Movement and animation respect pause and speed.

## Implementation

1. Pause/resume and speed changes from the sim scale every villager's walk speed and animation speed ratio.

## Scope Limits

- no slow motion effects

## Check When Done

- pausing stops villagers mid-walk, mid-step
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
