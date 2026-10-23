# 284 — Give Item

Hand something to an NPC.

## Implementation

1. Give (G) near an NPC opens a slot picker → `give` command.

2. The NPC reacts on its next think (it perceives the gift).

## Scope Limits

- no refusals yet

## Check When Done

- NPC holds the item after
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
