# Core Ideas (the methods used everywhere)

Covers: specs 025–052e. Last updated: 2026-10-10.

If you only read one guide besides the overview, read this one. The same handful of ideas shows up in every file. Once you know them, the code is much easier to follow. For each idea: **what it means**, **why it was chosen**, and **where to see it**.

---

## 1. Pure functions: "never change what you are given"

**What it means.** A function takes a world and some input, and returns a **new** world. It does not edit the old one. Compare:

```ts
// Not how we do it: edits the world in place
function addEvent(world, event) { world.events.push(event); }

// How we do it: builds and returns a new world, leaves the old one alone
function appendEvent(world, event) { return { ...world, events: [...kept, newEvent] }; }
```

`{ ...world, events: ... }` means "a copy of the world, except `events` is this".

**Why.** (a) A run can be replayed: same starting world + same inputs = same result. (b) You can hand the world to the viewer or a test without fear it gets changed behind your back. (c) Bugs are easier to find, because every change goes through a function that returns something you can look at.

**Where.** Every function in `src/sim` that "changes" something: [appendEvent](../../../src/sim/event-log.ts), [tick](../../../src/sim/scheduler.ts), [scheduleNextThink](../../../src/sim/think-schedule.ts), [markPerceived](../../../src/sim/perception.ts), [withEnergy](../../../src/sim/npc-state.ts). Almost every test has a "does not change the world it was given" case.

**The cost.** Copying a list on every change is slower than editing it. For the event log that is up to 2000 items per event, which is fine at this size, and the comment on [appendEvent](../../../src/sim/event-log.ts) says so.

---

## 2. Plain data: the whole world is JSON

**What it means.** `WorldState` contains only numbers, text, true/false, null, lists, and plain objects. No classes, no functions, no `Map`, no `Set`. You can run `JSON.stringify(world)` and `JSON.parse` it back and get exactly the same thing.

**Why.** The world must be savable to a file, copyable (`structuredClone`), sendable to a browser worker, and comparable with `toEqual` in tests. A `Map` or a function would break all of those.

**Where.** [WorldState](../../../src/sim/world.ts). A compile-time guard, `ContainsNonPlain<T>` in [plain-data.ts](../../../src/shared/plain-data.ts), proves the type has nothing else in it (the test is in [world.test.ts](../../../src/sim/world.test.ts)). This is also why the location graph uses plain objects (`Record`) rather than `Map`s.

---

## 3. Determinism: same seed, same result

**What it means.** Given the same starting content and seed, the program does exactly the same thing every time. Nothing depends on the real clock, a random number the program didn't control, or the order things happened to be stored in.

**How it is enforced.**

- **No wall-clock time or `Math.random` in `src/sim`.** A lint rule ([eslint.config.js](../../../eslint.config.js)) makes them errors there. Time is the game clock; randomness comes from the seeded generator in [rng.ts](../../../src/shared/rng.ts).
- **Sorted iteration.** Object keys come back in whatever order they were inserted, which can differ. So anywhere order matters, the code sorts first: `sortedKeys`, `compareStrings` in [records.ts](../../../src/shared/records.ts).
- **Tie-breaking by id.** If two routes are equally short, the one that sorts first by id wins ([pathing.ts](../../../src/sim/pathing.ts)). If three villagers are due at once, they come back in id order ([scheduler.ts](../../../src/sim/scheduler.ts)).

**Where to see it proved.** "Two worlds with the same seed are deep-equal" in [world.test.ts](../../../src/sim/world.test.ts); "ticking is deterministic" in [scheduler.test.ts](../../../src/sim/scheduler.test.ts); "same seed gives identical output" for the demo in [demo.test.ts](../../../tools/demo/demo.test.ts).

---

## 4. One source of truth: never store the same fact twice

**What it means.** If two places hold the same information, they can disagree. So each fact lives in exactly one place, and anything else is **worked out** from it when needed.

| Fact | The one place | What is derived from it |
|---|---|---|
| Where every object is | `world.placements` | A villager's **inventory** (`inventoryOf`), a container's **contents** (`contentsOf`), an object's **location** (`locationOf`) |
| Which locations exist | `world.graph.locations` | The map, `findRoute`, "is this a real place?" checks |
| Which speech a villager has heard | `heardUpTo` on the villager | What `perceive` returns as `heard` |
| What the events were | `world.events` | Perception of speech, the viewer's event list |

**Why.** There is no "the inventory says Mara holds the key but the key says it's on the table" bug, because there is no separate inventory to get out of step.

**Where.** [placement.ts](../../../src/sim/placement.ts), [inventory.ts](../../../src/sim/inventory.ts). The test "inventory is derived: changing a placement changes the inventory" is in [inventory.test.ts](../../../src/sim/inventory.test.ts).

---

## 5. Check data at the door, then trust it (Zod schemas)

**What it means.** Anything that comes from outside the program (content files, events from a save, buttons in the viewer, later: language-model replies) is checked with a **schema** the moment it comes in. After that, the rest of the code can rely on its shape.

[Zod](https://zod.dev) is the library. A schema describes what valid data looks like:

```ts
export const LocationSchema = z.strictObject({
  id: LocationIdSchema,            // must look like "loc:something"
  name: z.string().trim().min(1),  // not blank
  description: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1)),
  indoors: z.boolean(),
});
export type Location = z.infer<typeof LocationSchema>;   // the TypeScript type comes FROM the schema
```

Three habits to notice:

- **`strictObject`** rejects unknown fields, so a typo like `indor: true` is an error instead of being ignored.
- **Types come from schemas** (`z.infer`). There is never a hand-written type sitting next to a schema that could drift from it.
- **Closed lists.** The property vocabulary and the event types are fixed lists, so nothing can invent a new one. This matters later, when a language model proposes changes: it can only pick from the list.

**Where.** [locations.ts](../../../src/sim/locations.ts), [objects.ts](../../../src/sim/objects.ts), [npc-profile.ts](../../../src/sim/npc-profile.ts), [events.ts](../../../src/sim/events.ts), [placement.ts](../../../src/sim/placement.ts), and the viewer's [state.ts](../../../tools/viewer/state.ts).

---

## 6. Branded ids: a villager id can't be used as an object id

**What it means.** Ids are strings like `npc:mara`, `obj:rope`, `loc:square`. TypeScript treats `NpcId`, `ObjectId`, and `LocationId` as **different types**, even though all are text. Passing an object id where a location id is wanted is a compile error, not a bug found at runtime.

You make an id with a constructor that checks it: `npcId("npc:mara")` works; `npcId("obj:mara")` throws.

**Where.** [ids.ts](../../../src/shared/ids.ts); the matching Zod schemas are made by `idSchema("npc")` in [id-schemas.ts](../../../src/shared/id-schemas.ts). Runtime ids (events) come from counters (`evt:1`, `evt:2`, …), never from random numbers or timestamps, so they are repeatable.

---

## 7. `Result` versus throwing

**What it means.** Two ways a function can say "that didn't work":

| Use | When | Example |
|---|---|---|
| Return a `Result` (`{ ok: true, value }` or `{ ok: false, error }`) | The failure is something that can **normally happen** and the caller should handle | `findRoute` (no route), `locationOf` (object has no placement), `buildLocationGraph` (bad data) |
| `throw` an error | The failure means **a bug or bad startup data** that nothing can sensibly recover from | `createWorld` with inconsistent content, `perceive` for a villager that doesn't exist, `advanceTime` with negative minutes |
| Never throw out of a button | The viewer should not crash because of a typo | `applyAction` in [state.ts](../../../tools/viewer/state.ts) turns any failure into a one-line notice |

Many validators collect **every** problem, not just the first, so you can fix them all at once (e.g. `buildLocationGraph`, `checkInvariants`).

**Where.** [result.ts](../../../src/shared/result.ts).

---

## 8. Closed lists and exhaustive switches

**What it means.** When something can only be one of a fixed set (event type, property name), the code uses a **discriminated union**: every variant carries a `type` field naming it. A `switch` over it ends with `assertNever`, so adding a new variant without handling it everywhere is a **compile error**.

**Where.** [events.ts](../../../src/sim/events.ts) (`WorldEventSchema`), the exhaustive `switch` test in [events.test.ts](../../../src/sim/events.test.ts), and `assertNever` in [assert-never.ts](../../../src/shared/assert-never.ts).

---

## 9. Rules in `src/sim`, data in `src/content`, boundaries by lint

The project is split into folders with **import rules enforced automatically** (so the structure can't quietly rot):

| Folder | Holds | May import |
|---|---|---|
| `src/shared` | Small tools: ids, `Result`, RNG, sorting helpers | nothing from the others |
| `src/content` | **Data only**: the village, objects, villagers | `shared`, and *types* from `sim` |
| `src/sim` | **The rules** | `shared` (and `content` only in tests) |
| `tools/` | Terminal and browser tools | `sim`, `content`, `shared` |

That is why the tests that check the starter data live in `src/sim/` (e.g. [starter-locations.test.ts](../../../src/sim/starter-locations.test.ts)): `content` is not allowed to import the sim's schemas, but a test in `sim` is.

**Where.** The rules are in [eslint.config.js](../../../eslint.config.js) (the `boundaries` section).

---

## 10. Complexity discipline

**What it means.** Pick data structures that make the common operation fast, and write the cost down.

- **Look-ups by id use a `Map`/`Set` or a `Record`** (instant), not a search through a list.
- **Sorted lists are searched with binary search** (halving each step): [event-log.ts](../../../src/sim/event-log.ts).
- **Shortest path uses a priority queue** (Dijkstra): [pathing.ts](../../../src/sim/pathing.ts).
- **Every function slower than "instant" has a doc comment** like `Time O(L + E log E), space O(L + E)`. The rule is in [code-standards.md](../../code-standards.md).
- **Honest trade-offs are written down**, e.g. scanning all villagers is fine because there are about ten.

Determinism wins over speed: sorting to keep order stable is kept even when it isn't strictly needed.

---

## 11. How the tests are organised

Every module has a test file next to it (`foo.ts` → `foo.test.ts`). The styles used:

| Style | Example |
|---|---|
| Normal examples and edge cases | `clock.test.ts`: midnight rollover |
| **Cross-checking with a different method** | `pathing.test.ts` compares Dijkstra with a brute-force Floyd–Warshall for **every pair** of places |
| **Type-level tests** | `expectTypeOf` and `// @ts-expect-error` prove the compiler rejects wrong code (e.g. `"shiny"` is not a property name) |
| **Snapshot of text output** | `perception-text.test.ts` pins the exact prompt text |
| "Does not change its input" | in almost every file |
| Deliberately broken data | `invariants.test.ts` builds a broken world and expects each violation |

A shared fixture, [test-world.ts](../../../src/sim/test-world.ts), builds the starter village for tests.

---

## 12. Dev-time safety nets

Two checks run only in development and tests (`isDevBuild()` in [env.ts](../../../src/shared/env.ts)), not in production:

- **`tick` runs `assertInvariants` after every tick**, so an impossible state is caught the moment it appears.
- **`snapshotWorld` deep-freezes its copy**, so a reader that tries to change it gets an immediate error.
