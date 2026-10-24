# 289 — NPC Typing Indicator

Show that the NPC is thinking of a reply.

## Implementation

1. Show animated `…` in the history while the reply call is pending; disable Send meanwhile.

## Scope Limits

- no streaming

## Check When Done

- indicator appears during mock delay
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
