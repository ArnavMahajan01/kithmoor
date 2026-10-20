# 250 — Indoor Visibility

Villagers inside homes aren't standing in the street.

## Implementation

1. When a villager is at an `indoors` location, they walk to its `door:` point and fade out; leaving, they fade in at the door.

## Scope Limits

- no interiors

## Check When Done

- sleeping villagers are not in the street
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
