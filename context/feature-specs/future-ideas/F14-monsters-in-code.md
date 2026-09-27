# F14 — Monsters Are Game Code, Not Model Calls

> Status: future idea — not scheduled. Do not implement until moved into a numbered phase.

Keep combat responsive: monsters never wait for a language model.

## Implementation

1. Monster behavior uses plain state machines (idle, wander, chase, attack, flee).

2. Language models drive only people (villagers, trainers, maybe rare named creatures).

3. Add this as an invariant in `architecture-context.md` when scheduled.

## Scope Limits

- no model calls in the combat loop

## Check When Done

- invariant drafted
