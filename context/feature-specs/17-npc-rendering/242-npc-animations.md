# 242 — NPC Animations

Walk, idle and talk.

## Implementation

1. Reuse the animator (spec 230) for villagers: `walk` while moving, `idle` standing, `talk` while a speech bubble is up, and the activity's animation if the model has one (`sit`, `fish`, `sleep`), else `idle`.

## Scope Limits

- no emotes

## Check When Done

- animations match what each villager is doing
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
