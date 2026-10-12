# Picking Up, Dropping, and Giving

Covers: specs 057, 058, 059. Files: [pick-up.ts](../../src/sim/actions/pick-up.ts), [drop.ts](../../src/sim/actions/drop.ts), [give.ts](../../src/sim/actions/give.ts). Tests: [pick-up.test.ts](../../src/sim/actions/pick-up.test.ts), [drop.test.ts](../../src/sim/actions/drop.test.ts), [give.test.ts](../../src/sim/actions/give.test.ts). Last updated: 2026-10-12.

## What they are for

These three actions move **objects** between places, hands, and containers. They all work the same way underneath: an object's location is one entry in `world.placements` (see [objects and placement](../02-world-model/04-objects-and-placement.md)), so every one of these actions is "change that entry, and say so with an event".

- **Pick up**: from the room (or an open container) into your hands.
- **Drop**: from your hands to the ground, or into a container.
- **Give**: from your hands to someone else's hands.

Inventories and container contents are *derived* from placements, so nothing else needs updating: after a pick up, `inventoryOf` and `contentsOf` already give the new answer.

## The shape each one has

Each action has a **`checkX`** (can it happen? returns a `Result`, changes nothing) and an **`execX`** (does it, returns an `ActionResult`). `execX` runs `checkX` first. A refusal returns the rejection and the world is untouched. This is the [pattern from the overview](00-overview.md).

**Effects are immediate; time is the busy period after.** When Mara picks up the candle at 06:00, the candle is in her hands at 06:00. She is then busy for a minute ("picking up the candle") and can't start anything else until 06:01. This differs from walking, where the *location* changes only at the end, because there is nothing in between for an object to be.

| Action | Takes | Why |
|---|---|---|
| Pick up | 1 minute | The spec says so |
| Drop | instant | The spec doesn't say; assumed quick |
| Give | instant | The spec doesn't say; assumed quick |

These numbers live in one place, `ACTION_MINUTES` in [common.ts](../../src/sim/actions/common.ts).

## Pick up (`checkPickUp`, `execPickUp`)

An object can be picked up if it is **visible where the actor is**, using the very same rule that decides what a villager perceives (`visibleObjectsAt`). So "not here" covers all of these, because from the actor's point of view the object isn't there to take:

- it is in a different place;
- it is hidden;
- it is inside a closed or locked container;
- it is in someone else's hands;
- it doesn't exist.

Checks, in this order:

| # | Check | Rejection | Message example |
|---|---|---|---|
| 1 | The actor is free | `busy` | "You are still busy with something else." |
| 2 | They aren't already holding it | `already_holding` | "You are already holding the chapel key." |
| 3 | It is visible here | `not_here` | "The saint's relic isn't here." |
| 4 | It isn't `heavy` | `too_heavy` | "The reliquary is too heavy to pick up." |
| 5 | They have a free hand (fewer than 6) | `hands_full` | "Your hands are full." |

On success: placement becomes `{ heldBy: actor }`; a `picked_up` event records `from`, the placement it had before (e.g. `{ at: loc:chapel }` or `{ inside: obj:basket }`); the actor is busy for a minute. A container comes with its contents.

Example, at the chapel (Mara):

| Try | Result |
|---|---|
| Candle | picked up |
| Reliquary | "The reliquary is too heavy to pick up." |
| Relic (inside the locked reliquary) | "The saint's relic isn't here." *until the reliquary is unlocked and open, then it works* |
| Rope (it's at the farm) | "The rope isn't here." |
| Chapel key (she already holds it) | "You are already holding the chapel key." |

**There are no ownership rules.** The world doesn't ask whose something is; that is a social matter for the villagers (a later phase).

## Drop (`checkDrop`, `execDrop`)

`execDrop(world, actorId, objectId, into?)`. With no `into` the object goes on the ground at the actor's place. With `into` it goes inside that container. Checks:

| # | Check | Rejection | Message example |
|---|---|---|---|
| 1 | The actor is free | `busy` | |
| 2 | They are holding the object | `not_holding` | "You aren't holding the candle." |
| 3 | (with `into`) it isn't the object itself | `nothing_happens` | "Nothing happens." |
| 4 | The container is here: visible, or held by the actor | `not_here` | "The basket isn't here." |
| 5 | It is a container | `not_a_container` | "You can't put things inside the candle." |
| 6 | It is open (not closed, not locked) | `closed` | "The reliquary is closed." |
| 7 | It has room (under its `capacity`) | `full` | "The basket is full." |

Notes:

- A container the actor is *holding* counts as here, so you can put things into your own basket.
- Dropping a container drops its contents with it.
- On success a `dropped` event is emitted with `to`, the placement the object ended up in (ground at a place, or inside a container).
- It is instant.

## Give (`checkGive`, `execGive`)

`execGive(world, actorId, objectId, recipientId)`. Checks:

| # | Check | Rejection | Message |
|---|---|---|---|
| 1 | The giver is free | `busy` | |
| 2 | They hold the object | `not_holding` | "You aren't holding the rope." |
| 3 | The recipient isn't themselves | `nothing_happens` | "Nothing happens." |
| 4 | The recipient exists and is at the same place | `not_present` | "That person isn't here." |
| 5 | The recipient has a free hand | `recipient_hands_full` | "Their hands are full." |

On success the placement moves to `{ heldBy: recipient }` and a `gave` event is emitted. The recipient **always accepts** for now (refusing gifts is an open question in the [tracker](../../context/progress-tracker.md)). The player can give and receive too. A villager who receives something gains 2 affection for the giver (the `gift` rule, see [relationships](../07-memory/04-relationships.md)).

The "not here" message says "That person" rather than a name, because villager names are content, not part of the world state (see [the world state guide](../02-world-model/06-world-state.md)). A later text layer can add the name.

## Where to find things

| What | Where |
|---|---|
| Visibility rule used by pick up and drop | `visibleObjectsAt` in [perception.ts](../../src/sim/perception.ts) ([how it works](../02-world-model/08-perception.md)) |
| Carry limit | `canCarryMore`, `CARRY_LIMIT` in [inventory.ts](../../src/sim/inventory.ts) |
| Container rules | `isContainer`, `isClosed` in [objects.ts](../../src/sim/objects.ts), `contentsOf` in [placement.ts](../../src/sim/placement.ts) |
| Shared pieces | `checkCanAct`, `startBusy`, `thingPhrase`, `emit` in [common.ts](../../src/sim/actions/common.ts) |

## Try it

In the viewer, select a villager and use the **Pick up**, **Drop**, and **Give** rows; a refusal shows the world's message ([viewer guide](../dev-tools/viewer.md)). Demo section 11 walks through all three with refusals ([demo guide](../dev-tools/demo.md)).
