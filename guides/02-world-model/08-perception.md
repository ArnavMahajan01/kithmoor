# Perception: What a Villager Sees and Hears

Covers: specs 047, 048, 049, and 052b. Files: [perception.ts](../../src/sim/perception.ts), [perception-text.ts](../../src/sim/perception-text.ts). Tests: [perception.test.ts](../../src/sim/perception.test.ts), [perception-text.test.ts](../../src/sim/perception-text.test.ts). The "People here" and "Things here" labels were set in spec 097. Last updated: 2026-10-10.

## What it is for

A villager can only act on what they **know**. Perception is the answer to "from where this villager stands right now, what do they see, who is with them, what are they holding, and what have they just heard?" It is the **raw input to a villager's next decision**. Whatever is not in the perception, the villager does not know.

There are two steps, kept separate:

1. `perceive` builds a **structure** (ids and plain data).
2. `renderPerception` turns it into **short text** for a prompt.

## `perceive(world, npcId)`

Returns a `Perception`:

| Field | Meaning |
|---|---|
| `time`, `timeOfDay` | Now |
| `location` | The villager's place |
| `objectsHere` | Visible objects in the room, sorted by id |
| `actorsHere` | Everyone else here, each with `id` and `activity` (the villager themself is left out; the player is included) |
| `carrying` | What the villager holds |
| `heard` | Speech at this place that they haven't heard yet (see below) |
| `eventCursor` | A number used by `markPerceived` |
| `self` | The villager's own `NpcState` |

An unknown villager id throws a `RangeError` (it would be a bug in the caller).

### What counts as "visible": `visibleObjectsAt`

The rules:

1. An object **lying in the room** (`at` that place) is visible, unless it has the property `hidden`.
2. An object **inside a container** is visible only if the container itself is visible **and not closed**. A container is closed when `open` is false or it is `locked` (`isClosed`).
3. A `hidden` object hides **everything inside it too**.
4. Objects **held by someone** are not "lying in the room".

The method: one pass over all placements builds (a) a list of things lying in this room and (b) a "what is inside what" lookup. Then it works through the room's things with a to-do stack: for each visible container that is open, it adds the things inside it to the stack. Anything inside a closed or hidden container is never reached, so it never appears. Cost: time O(P + V log V) for P placements and V visible things.

Example: the relic sits inside the locked reliquary at the chapel, so a villager there sees *Candle, Prayer Book, Reliquary* and **not** the relic. Set the reliquary to `locked: false, open: true` and the relic appears.

### What was "heard": the cursor

This is the subtle part. The requirement is that **each line of speech is heard exactly once**.

The first attempt was "speech since the villager last thought". It broke: a line said in the same minute as the last think was either missed or heard twice. The fix uses **event numbers** instead of times:

- Every villager has `heardUpTo` (a number, starts at 0): "I have taken in everything up to event N".
- `perceive` returns the `said` events **numbered above** `heardUpTo`, at the villager's current place, excluding the villager's own lines. It also returns `eventCursor`: the number of the last event in the log right now.
- `markPerceived(world, npcId, perception)` sets `heardUpTo = perception.eventCursor`. The next `perceive` then skips everything already covered.

The calling pattern:

```ts
const seen = perceive(world, mara);              // read
world = markPerceived(world, mara, seen);        // mark right away, before any slow work
// ...slow work such as a model call; speech added meanwhile gets a higher number...
// next time, perceive returns only the new speech
```

Marking uses the cursor **from the perception**, not "whatever is latest now", so speech that arrives while a slow model call is running is heard next time instead of being lost. The cursor never moves backwards.

**Known gap.** A villager who walks to a place still hears speech said there *before* they arrived, the first time they look. The `arrived` event now exists, so it can be fixed (on arrival, move the villager's cursor to the latest event). It is listed under Follow-ups in the [tracker](../../context/progress-tracker.md).

## Perception to text: `renderPerception(perception, names)`

Produces short labelled lines, using **display names, never raw ids**:

```
Time: Day 1, 06:00 (dawn)
Place: The Chapel
People here: Tom (praying), the newcomer
Things here: Candle, Prayer Book, Reliquary
You carry: Chapel Key
You heard:
- Tom said "Morning, Mara."
```

Details:

- Empty parts read "People here: nobody", "Things here: nothing notable", "You carry: nothing", "You heard: nothing".
- A villager doing something shows it in brackets; "idle" is left out.
- The player is called **"the newcomer"**.
- If a name is missing, the text says "someone", "something", or "somewhere" rather than printing a raw id.
- **Speech is shown JSON-escaped on one line.** A player could type something nasty like `hi"` followed by a new line starting with `You carry: the crown`. Escaping turns the quote and the newline into harmless characters, so the line can't fake a new section or close its own quotes. (The proper quoting helper for player text arrives with the prompts phase; see spec 094.)
- The starter world's output stays under 120 words, which is tested.

### Names: `buildNames(world, villagers)`

`renderPerception` needs a `NameLookup`: display names for places, objects, and actors. Places and objects come from the world; villager names come from their **profiles** (the world only holds states). Build it with `buildNames(world, STARTER_NPCS)`.

## Where this gets used

- The viewer shows each villager's current perception text and has a **Look** button that does `perceive` + `markPerceived` ([viewer.md](../dev-tools/viewer.md)).
- Later, the "minds" phase will feed this text into the villager's decision prompt.
