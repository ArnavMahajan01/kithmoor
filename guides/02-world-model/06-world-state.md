# World State, Creating a World, and Snapshots

Covers: specs 042, 043, 044. Files: [world.ts](../../src/sim/world.ts), [snapshot.ts](../../src/sim/snapshot.ts). Tests: [world.test.ts](../../src/sim/world.test.ts), [snapshot.test.ts](../../src/sim/snapshot.test.ts). Test helper: [test-world.ts](../../src/sim/test-world.ts). Builder: [src/bridge/starting-world.ts](../../src/bridge/starting-world.ts). Last updated: 2026-10-17.

## What it is for

`WorldState` is **the whole simulation in one value**: the clock, the map, every object and where it is, every villager, every event so far, and the random-number generator's position. Hold a `WorldState` and you hold everything. Hand it to a function and you get a new one back. Save it and you have saved the game.

## The fields

```ts
interface WorldState {
  time:       GameTime;                       // what time it is
  graph:      LocationGraph;                  // the places and the paths between them
  objects:    Record<ObjectId, WorldObject>;  // what each object is like
  placements: Record<ObjectId, Placement>;    // where each object is
  npcs:       Record<NpcId, NpcState>;        // each villager's current condition
  player:     ActorState;                     // the player's place and activity
  useRules:   UseRule[];                      // what using things does, in the order tried (content, copied in)
  events:     WorldEvent[];                   // what has happened (capped), oldest first
  counters:   IdCounters;                     // last id handed out per kind, e.g. { evt: 7 }
  refereeCalls: RefereeCalls;                 // referee questions asked, by day then villager (empty until used)
  memories: MemoryStreams;                    // what each villager remembers, oldest first (07-memory)
  observedUpTo: number;                       // last event number turned into memories
  reflections: ReflectionJobs;                // each villager's latest nightly reflection job
  relationships: Relationships;               // trust, affection and a note, villager → villager or player
  facts:      Facts;                          // every fact, by id (08-knowledge)
  knowledge:  Knowledge;                      // which facts each actor holds, when, from whom, believed or not
  secrets:    Secrets;                        // facts each villager hides, and how (guarded / will_lie / shame)
  rumors:     Rumor[];                        // things said that the speaker did not hold
  lies:       Lie[];                          // every lie told, one per listener
  claimCounts: ClaimCounts;                   // checked claims per category (valid, hallucinated, lie, …)
  claimsCheckedUpTo: number;                  // last event number whose speech was checked for claims
  conversations: Conversations;               // every conversation, active and ended (09-npc-conversations)
  conversationCooldowns: ConversationCooldowns; // when each pair of villagers last finished talking
  journal:    Journal;                        // the player's clues, heard rumors, and notes (10-player-in-sim)
  mystery:    MysteryState | null;            // the running mystery: solution, timeline, progress, nudges (11-mystery)
  outcome:    Outcome | null;                 // solved / wrong / abandoned once the run ends (11-mystery)
  rngState:   number[];                       // where the seeded random generator is up to
}
```

Notes:

- **No separate `locations` field.** The spec listed `locations` and `graph` separately, but the graph already contains the locations (`graph.locations`), and storing them twice would let them disagree (see [01-core-ideas.md](01-core-ideas.md), idea 4).
- **No `inventory` field.** Derived from `placements`.
- **All fields are `readonly`**, so TypeScript stops you changing a world by accident.
- **It is plain JSON** (idea 2). A type-level test proves there are no Maps, Sets, classes or functions.
- **Villager *profiles* are not in the world.** They are content. The world holds only each villager's *state*; the profile is looked up by id when needed (e.g. for names).

## Creating a world: `createWorld(input)`

```ts
createWorld({ seed, locations, edges, objects, placements, npcs, useRules?, playerStart? })
```

The inputs are the content lists. What it does:

1. Checks the seed is a whole number.
2. Builds the graph with `buildLocationGraph`.
3. Indexes the objects by id; creates each villager's state at their **home** (`createNpcState`), idle and due to think straight away.
4. Checks every placement with `validatePlacements` (with targets, so `at` and `heldBy` must be real) and `missingPlacements`.
5. Puts the player at `loc:square` (or `playerStart`), and copies in the use rules (none by default; a duplicate rule id is an error).
6. Sets the start time to **Day 1, 06:00** (`START_TIME`), event list empty, counters `{ evt: 0, mem: 0, fact: 0, conv: 0, rumor: 0 }`, no referee calls (`{}`), no facts, knowledge, secrets, rumors or lies, every claim count at 0, no conversations or cooldowns, an empty journal, no mystery and no outcome (`applyMysterySeed` adds one, [11-mystery](../11-mystery/01-the-seed.md)), and `rngState` from the seed (`createRng(seed).state()`).
7. Returns a **deep copy** (`structuredClone`) so the world shares no objects with the content constants.

**If anything is inconsistent it throws one error listing every problem**, for example:

```
Cannot create world:
  - npc:tom has unknown home loc:atlantis
  - obj:ghost is placed but is not a known object
```

That is a bug in the data, not something to recover from at runtime, so it throws instead of returning a `Result`.

**Same seed, same world.** The tests build two worlds with the same seed and require them to be deep-equal; different seeds differ only in `rngState`.

## Snapshots: `snapshotWorld(world, options?)`

A snapshot is a **safe copy for readers** (the screen, the harness, saves). It is a `structuredClone`, so it shares nothing with the live world.

- **In development and tests** the copy is also **deep-frozen** (`deepFreeze`): any attempt to change it throws a `TypeError` immediately.
- **In production** it is a plain copy (no freezing cost).
- `options.freeze` overrides which one you get.

Dev versus production is decided by `isDevBuild()` ([env.ts](../../src/shared/env.ts)): true in Node/tests unless `NODE_ENV=production`, and in the browser it follows Vite's dev flag.

Cost: time and space proportional to the size of the world.

## Test and tool helpers

Building the starter village needs the content files, but `src/sim` is not supposed to depend on content. So the builders sit outside it:

- [test-world.ts](../../src/sim/test-world.ts) → `starterWorld(seed)` for tests (the only non-test sim file that imports content).
- [src/bridge/starting-world.ts](../../src/bridge/starting-world.ts) → `createStarterWorld(seed)`, and `startingWorld(seed, mystery)` with a mystery applied. The game's worker builds its world here (phase 13), the first runtime code that puts content and the sim together. [tools/shared/starter-world.ts](../../tools/shared/starter-world.ts) re-exports `createStarterWorld` for the demo, the viewer and the guide map, and the harness uses `startingWorld`, so there is one builder.
