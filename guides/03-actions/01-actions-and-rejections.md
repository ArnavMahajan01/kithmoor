# Action Types and Rejections

Covers: specs 053, 054, and the additions from 058, 061, and 066. Files: [types.ts](../../src/sim/actions/types.ts), [rejection.ts](../../src/sim/actions/rejection.ts). Tests: [types.test.ts](../../src/sim/actions/types.test.ts), [rejection.test.ts](../../src/sim/actions/rejection.test.ts). Last updated: 2026-10-16.

## The seven actions

`ActionSchema` is a Zod **discriminated union**: each action has a `type` field naming it. Anything not in this list (`fly`, `teleport`, `attack`) is rejected. This is the *closed set of things the world can do*.

| `type` | Fields | Meaning | Runs yet? |
|---|---|---|---|
| `move_to` | `to` (a place) | Walk somewhere | **Yes** ([walking](02-walking.md)) |
| `pick_up` | `objectId` | Take something here | **Yes** ([handling](03-handling-things.md)) |
| `drop` | `objectId`, optional `into` (a container) | Put down something carried, on the ground or into a container | **Yes** ([handling](03-handling-things.md)) |
| `give` | `objectId`, `to` (an actor) | Hand something to someone here | **Yes** ([handling](03-handling-things.md)) |
| `say` | `text`, optional `to` | Speak to everyone here, or to one person | **Yes** ([speaking](04-speaking-and-waiting.md)) |
| `use` | `objectId`, optional `targetId` | Use an object, maybe on something | **Yes** ([using things](05-using-things.md)) |
| `wait` | `minutes`, optional `activity` | Do nothing for a while, doing something named | **Yes** ([waiting](04-speaking-and-waiting.md)) |

Rules the schema enforces: ids must be the right kind (`to` for `move_to` must be a `loc:…` id, `objectId` an `obj:…` id); speech is trimmed and can't be blank; `wait` takes a positive **whole** number; extra fields are rejected. The type `Action` is derived from the schema, and `ACTION_TYPES` is the list.

**The actor is not part of the action.** `{ type: "move_to", to }` doesn't say who walks. The caller passes the actor separately (`execMoveTo(world, actorId, to)`), so a villager's plan is just a list of actions.

## What an action returns

```ts
type ActionResult = Result<ActionOutcome, Rejection>;
interface ActionOutcome { world: WorldState; events: WorldEvent[] }
```

- **Success:** `{ ok: true, value: { world, events } }`: the new world, and the events this action added (they are already in `world.events`; the list is a convenience so a caller can react to just them).
- **Refusal:** `{ ok: false, error: { code, message } }`.

## Rejections: when the world says no

`Rejection` is `{ code, message }`. The code is for programs; the message is for the villager.

`REJECTION_CODES` is a closed list. Each code has exactly one message builder in `REJECTION_MESSAGES`, typed so that **adding a code without a message does not compile**.

| Code | Message | Used by |
|---|---|---|
| `not_here` | "The relic isn't here." | pick up, drop (the container), use |
| `not_holding` | "You aren't holding the rope." | drop, give |
| `too_heavy` | "The reliquary is too heavy to pick up." | pick up |
| `unreachable` | "You can't find a way to Forest Edge." | walk |
| `not_present` | "That person isn't here." | give, use |
| `hands_full` | "Your hands are full." | pick up |
| `nothing_happens` | "Nothing happens." | drop (into itself), give (to yourself), say (blank line), use (no rule fits) |
| `unknown_place` | "You don't know where that is." | walk |
| `already_there` | "You are already at The Chapel." | walk |
| `busy` | "You are still busy with something else." | every action except say |
| `already_holding` | "You are already holding the rope." | pick up |
| `closed` | "The reliquary is closed." | drop |
| `full` | "The basket is full." | drop |
| `not_a_container` | "You can't put things inside the candle." | drop |
| `recipient_hands_full` | "Their hands are full." | give |
| `not_free` | "That person is busy right now." | the player's `talk` ([10-player-in-sim](../10-player-in-sim/01-commands-and-conversations.md)) |
| `settled` | "The matter is already settled." | the player's `accuse` once the run has an outcome ([11-mystery](../11-mystery/03-accusation-and-ending.md)) |

The first seven are the spec's list. The others were added as actions needed them: `unknown_place`, `already_there`, and `busy` for walking; `already_holding`, `closed`, `full`, `not_a_container`, and `recipient_hands_full` for handling things; `not_free` for the player starting a conversation; `settled` for an accusation after the run is over.

### How a message is built

`reject(code, details)` looks up the builder for that code and fills in the names:

```ts
reject("not_here", { thing: "the relic" })   // → { code: "not_here", message: "The relic isn't here." }
reject("hands_full", {})                     // → { code: "hands_full", message: "Your hands are full." }
```

- The `details` type depends on the code: `not_here` needs `{ thing }`, `unreachable` needs `{ place }`, `hands_full` needs `{}`. Giving the wrong details is a compile error.
- `thing` and `place` are **display names, not ids**. `objectPhrase("Saint's Relic")` turns an object's name into `"the saint's relic"` for the middle of a sentence. Place names are used as they are ("The Chapel").
- Messages are in the second person ("You are already at…") or neutral ("The relic isn't here."), from the actor's point of view, ready to become a memory. `not_present` capitalises its first word, so a neutral phrase ("that person") or a name both read correctly.

### Adding a rejection code

1. Add the code to `REJECTION_CODES`.
2. Add its details to `RejectionDetails` and its builder to `REJECTION_MESSAGES` (the compiler will insist on both).
3. Add an example to `rejection.test.ts` and update the table above.

## Why a closed list with typed messages

Later, these messages feed a villager's memory and prompts. Having every refusal go through one place means the wording is consistent, never contains raw ids, and a language model never invents reasons. The refusal logic is plain code.
