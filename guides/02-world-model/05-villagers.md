# Villagers, Actors, and Inventory

Covers: specs 037, 038, 039, 040, 041, and parts of 052b, 056, 067, and 068. Files: [actors.ts](../../src/sim/actors.ts), [npc-profile.ts](../../src/sim/npc-profile.ts), [npc-state.ts](../../src/sim/npc-state.ts), [inventory.ts](../../src/sim/inventory.ts); data in [src/content/npcs/](../../src/content/npcs). Tests: [actors.test.ts](../../src/sim/actors.test.ts), [npc-profile.test.ts](../../src/sim/npc-profile.test.ts), [npc-state.test.ts](../../src/sim/npc-state.test.ts), [inventory.test.ts](../../src/sim/inventory.test.ts), [starter-npcs.test.ts](../../src/sim/starter-npcs.test.ts). Also the goals, routine, and thinking fields added in `05-npc-decisions` (098, 107, 108, 110). Last updated: 2026-10-14.

## What it is for

Villagers (and the player) are the things that will *do* stuff. This area describes **who they are** and **what condition they are in right now**, split into three layers:

```
ActorState       what ANY actor has: an id, a place, what they're doing, whether they're busy      (villagers + the player)
   └─ NpcState   what a VILLAGER additionally has that changes: energy, hunger, mood, thoughts, when to think next
NpcProfile       a villager's FIXED personality: name, age, role, traits, how they talk, backstory     (content; never changes)
```

Keeping the unchanging personality (**profile**) apart from the changing condition (**state**) means the personality stays plain content data and the world state stays small.

## Actors (`actors.ts`)

`ActorId` is `NpcId | "player"`: a villager's id, or the literal word `"player"`.

```ts
interface ActorState {
  id: ActorId;
  location: LocationId;       // where they are
  activity: string;           // short text, e.g. "idle" or "fishing"
  busyUntil: GameTime | null; // set while an action is in progress
  pending: PendingAction | null; // what is in progress (a walk: where from and to), set with busyUntil
}
// PendingAction = { type: "move_to", from: LocationId, to: LocationId }
```

| Function | What it does |
|---|---|
| `actorsAt(world, locationId)` | Everyone at a place, sorted by id (villagers first, then the player). Scans all actors; there are only about ten, so that is cheap |
| `getActor(world, id)` | Look up the player or a villager by id |
| `isBusy(actor, now)` | True while `busyUntil` is still in the future |

`pending` records what the actor is in the middle of, so that the clock knows how to finish it. A walking actor has `busyUntil` set to the arrival time and `pending` set to the walk; they stay at their old `location` until it finishes. Only walking exists so far. See [walking](../03-actions/02-walking.md).
| `IDLE_ACTIVITY` | The word `"idle"`, used when someone isn't doing anything |

## Villager profile (`npc-profile.ts`)

`NpcProfileSchema` describes the **fixed** side:

| Field | Rule |
|---|---|
| `id` | `npc:…` |
| `name`, `role`, `speechStyle` | not blank |
| `age` | whole number, 1 to 120 |
| `traits` | at most **6** (`TRAITS_MAX`) |
| `backstory` | at most **600 characters** (`BACKSTORY_MAX_CHARS`) |
| `homeId` | a `loc:…` id |
| `startingGoals` | list of text, at most **5** (`GOALS_MAX`) |
| `routine` | *(optional)* habits through the day: `{ from, hint, activity? }`, where `from` is a part of the day (`dawn` … `night`). Shown to the villager as a habit, never enforced. `currentRoutine(profile, phase)` in [routine.ts](../../src/sim/routine.ts) picks the one that applies; before a villager's first habit of the day, the last one still applies (the night carries over) |

Unknown fields (e.g. `secrets`) are rejected on purpose: secrets come with the mystery, later. The optional `relationships` field gives how the villager feels about others at the start ([07-memory](../07-memory/04-relationships.md)). The limits exist because profile text goes into every decision prompt, so it must stay short.

The three starter profiles are in [src/content/npcs/](../../src/content/npcs): Mara, Tom, Elda.

## Villager state (`npc-state.ts`)

`NpcState` is an `ActorState` plus:

| Field | Meaning |
|---|---|
| `energy` | 0–100. 100 is fully rested |
| `hunger` | 0–100. 0 is full, 100 is starving |
| `mood` | a word like "calm" |
| `currentIntent` | what they're trying to do, in their words, or `null` |
| `lastThought` | their last thought, or `null` |
| `goals` | what they want to do today, at most 5, copied from `startingGoals` at the start. Changed only by reflection or the mystery, never by a decision |
| `pinnedGoals` | goals reflection can never remove (the mystery's); always first in `goals`. Empty at the start |
| `opinionOfPlayer` | one line on what they make of the newcomer, refreshed each night by reflection. Empty at the start |
| `recentIntents` | their last three intents, oldest first, so a villager stuck repeating one can be told ([decisions guide](../05-npc-decisions/04-deciding-and-applying.md)) |
| `inConversation` | the conversation they are in, or `null`. While set they don't think or run a plan ([09-npc-conversations](../09-npc-conversations/00-overview.md)) |
| `thinking`, `thinkingSince` | true (and since when) while a model call for them is pending; see [thinking](../05-npc-decisions/05-the-mind-loop.md) |
| `fallbacks` | how many times a failed model call was covered by a fallback |
| `plan` | up to 5 queued actions, run one after another ([plans](../03-actions/06-executor-and-plans.md)); empty when they have none |
| `watchFor` | people whose arrival where they are should interrupt them; empty for now |
| `heardUpTo` | a number: the last event their perception covered (see below) |
| `nextThinkAt` | when they should next think |

Helpers:

- `clampStat(n)` keeps a number inside 0–100 (infinity becomes the nearest bound; `NaN` is a bug and throws).
- `withEnergy(state, n)` / `withHunger(state, n)` return a **copy** with the value set and clamped.
- `createNpcState(profile, time)` builds a new villager: at their home, idle, energy 80, hunger 20, mood "calm", their goals copied from the profile, due to think right now (`NPC_START` holds the starting numbers).

Energy and hunger **decay** as time passes (see [needs](../03-actions/07-needs-and-event-text.md)); eating lowers hunger and sleeping restores energy.

### `heardUpTo`: why it exists

Each line of speech must be heard **once**. Each event has a number (`evt:12` is 12). `heardUpTo` stores "I have taken in everything up to event N". When the villager next looks around, `perceive` returns only speech numbered above that, and `markPerceived` moves the number forward. This replaced an earlier, simpler idea ("speech since I last thought") that heard the same line twice. Full details: [08-perception.md](08-perception.md).

## Inventory (`inventory.ts`)

An inventory is **not stored** anywhere. It is worked out from `world.placements` every time.

| Function | What it does |
|---|---|
| `inventoryOf(world, actorId)` | The objects that actor holds directly (`heldBy` them), sorted by id. Things inside a basket they hold are not listed separately |
| `isHolding(world, actorId, objectId)` | Instant check against that one object's placement |
| `canCarryMore(world, actorId)` | True if they hold fewer than `CARRY_LIMIT` (6) |

Nothing here picks things up or puts them down yet; that comes with actions. The carry limit is already enforced by the invariant checker ([09-time-and-thinking.md](09-time-and-thinking.md)).


The optional `voicePitch` field (spec362) is checked from0.5 to2 and read only by speech-blip playback. It defaults to1 for older profiles. It is not an NPC need, decision input or rule; see [audio](../29-audio/00-overview.md).
