# 283 — Use Item on Target

The player uses one thing on another.

## Implementation

1. Slot action "Use…" then pick a highlighted target (object or self) → `use` command.

2. Show the rule message or referee narration as a toast.

## Scope Limits

- no crafting menus

## Check When Done

- bucket on river makes it wet
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.


## Resolved implementation decision (2026-10-23)

The author authorized choosing the approach. Use the existing modal and player command rules:
- Offer Yourself, the currently highlighted object, and the named current location.
- A location target omits targetId, matching the existing sim contract (the river has water tags).
- Recheck that the item is held and an object target is still selected when submitting.
- Cancel returns to the satchel without sending a command.
- Show player used-event rule text, narration if supplied, and action rejection messages. Do not add a new model-referee pathway for player actions.
