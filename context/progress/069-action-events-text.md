# 069 — Events to Text

- **Spec:** [069-action-events-text.md](../feature-specs/03-actions/069-action-events-text.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/event-text.ts`: `describeEvent(event, names, viewpoint)` gives one sentence for any event. Exhaustive over event types.
- The viewpoint (an actor, or `null` for a neutral narrator) changes the wording: "You picked up the candle." for the one who did it, "Mara picked up the candle." for anyone else, "Mara gave you the candle." for the recipient, and "…said to you: …" for the person spoken to.
- A use shows the rule's own message to the user and "Mara used the chapel key on the reliquary." to others. A private thought or the reason for a refusal is only shown to the one it belongs to. Speech is quoted JSON-style so it can't run on. Missing names become "someone", "something", "somewhere".

## Verified

- `event-text.test.ts`: inline snapshots of every event type from a neutral narrator and from the actor's own point of view (the spec's snapshot test); every type has a description from five viewpoints, with no raw ids.
- Also covered: the recipient and addressee wording, observers, the player, the details of each wording, and fallbacks for missing names.
- `npm run check` passes.

## Notes

- No model paraphrasing (per the spec's scope limits).
