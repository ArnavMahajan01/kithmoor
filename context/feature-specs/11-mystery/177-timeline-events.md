# 177 — Timeline Events

Fixed things that happen on certain days.

## Implementation

1. Add `TimelineEvent = { at: GameTime; kind: 'say' | 'arrive' | 'reveal'; ... }` run by the scheduler.

2. Relic seed: Day 3 the bishop's agent arrives at the tavern asking about the relic (a scripted visitor who only speaks lines from data).

## Scope Limits

- timeline events never decide for villagers

## Check When Done

- the event fires once at the right time
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
