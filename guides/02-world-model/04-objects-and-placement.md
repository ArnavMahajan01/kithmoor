# Objects, Properties, and Placement

Covers: specs 032, 033, 034, 035, 036, and the `gone` placement from 064. Files: [properties.ts](../../src/sim/properties.ts), [objects.ts](../../src/sim/objects.ts), [placement.ts](../../src/sim/placement.ts); data in [src/content/objects.ts](../../src/content/objects.ts). Tests: [properties.test.ts](../../src/sim/properties.test.ts), [objects.test.ts](../../src/sim/objects.test.ts), [placement.test.ts](../../src/sim/placement.test.ts), [starter-objects.test.ts](../../src/sim/starter-objects.test.ts). Last updated: 2026-10-21.

## What it is for

The village has things in it: a rope, a lantern, a locked chest with a relic inside. The world model has to know **what each thing is like** and **where it is**, in a way that:

- needs no special code for each object (a rope is not a special case; it is just data), and
- is safe for a language model to reason about later, because the model can only talk about properties from a fixed list.

Two separate ideas, kept apart on purpose:

| Idea | Question | Where |
|---|---|---|
| **Object** | What is it like? | `objects.ts`, `properties.ts` |
| **Placement** | Where is it? | `placement.ts` |

An object **does not know where it is**. That is stored elsewhere, so there is only ever one answer to "where is it?".

## Properties: a closed vocabulary

`PROPERTY_VOCABULARY` in `properties.ts` is the **complete list** of things an object can be described with. Nothing outside this list is allowed, ever (architecture rule 9).

**Flags** (true/false):

| Name | Meaning |
|---|---|
| `wet` | Soaked with water |
| `lit` | Burning or giving off light |
| `broken` | Damaged and no longer works as intended |
| `open` | Open, so its inside can be reached |
| `locked` | Cannot be opened without the right key |
| `hidden` | Not noticed by anyone who isn't searching |
| `edible` | Can be eaten |
| `heavy` | Too heavy to carry far |
| `tieable` | Can be tied to or around something |
| `flammable` | Catches fire easily |
| `sharp` | Can cut |
| `dirty` | Covered in dirt or grime |

**Numbers:**

| Name | Meaning |
|---|---|
| `length_m` | Length in metres |
| `uses_left` | How many more times it can be used |
| `value` | Worth in coins |

Helpers: `isKnownProperty(name)` (is it in the list?), `propertyKind(name)` ("flag" or "number"), `PropertyNameSchema` (a Zod check), and the type `PropertyName` (a union of all the names, so `"shiny"` is a **compile error**).

To add a property, add one row to `PROPERTY_VOCABULARY`. The rule is: only when a real object or rule needs it.

## Objects

`ObjectSchema` in `objects.ts`:

| Field | Meaning |
|---|---|
| `id` | e.g. `obj:rope` |
| `name`, `description` | Display name and one sentence |
| `tags` | Free-form labels such as `"tool"`, `"food"`, `"container"`. `"mystery"` (`MYSTERY_TAG`) marks a mystery object: memories about it are never merged or pruned and count as more important |
| `properties` | e.g. `{ tieable: true, length_m: 3 }`; names from the vocabulary only |
| `capacity` | Optional, containers only: the most things that fit directly inside |

The schema also checks **the kind of each value**: `wet: 3` is rejected because `wet` is a flag and needs true/false (message: *"wet is a flag and needs a boolean, got 3"*). And `capacity` is only allowed on something tagged `container`.

### Containers and closed containers

An object with the tag `container` can hold other objects. Two helper functions:

- `isContainer(object)`: has the `container` tag.
- `isClosed(object)`: `open` is `false` **or** it is `locked`. A container with no `open` setting at all (like a basket) counts as **always open**.

"Closed" matters for perception: you can't see inside a closed container (see [08-perception.md](08-perception.md)).

## Placement: where things are

A placement is one of four shapes (`PlacementSchema`):

```ts
{ at: "loc:chapel" }        // lying in a place
{ heldBy: "npc:mara" }      // carried by a villager, or { heldBy: "player" }
{ inside: "obj:reliquary" } // inside a container
{ gone: true }              // used up (eaten): a known object that is nowhere
```

All placements live in **one record** on the world: `world.placements`, keyed by object id (`Placements = Record<ObjectId, Placement>`). Every object has exactly one entry.

### `locationOf(world, objectId)`: "which place is this in?"

Follow the chain of placements upward until you reach a place:

```
coin  is inside  box
box   is inside  cart
cart  is at      loc:square         →  the coin is in loc:square
```

A held object resolves to its holder's location. It returns a `Result`, so an object with no placement, a missing holder, or a loop gives an error instead of crashing. It remembers which objects it has passed through, so a loop is detected rather than running forever. Cost: time and space proportional to the nesting depth.

### `contentsOf(world, containerId)`: "what is directly inside?"

Scans the placements for `{ inside: containerId }` and returns the ids sorted. Only **directly** inside, not things inside containers inside it. It scans instead of keeping a second list, so contents can never disagree with placements.

### `validatePlacements(objects, placements, targets?)`: "is this consistent?"

Returns **every** problem found. It checks:

- every placed object is a known object
- anything `inside` something is inside a **real container** (not a rope, not nothing)
- a container holds **no more than its capacity**
- **no cycles** (a box inside itself, or inside its own contents)
- if `targets` (the known places and villagers) is passed: every `at` is a real place and every `heldBy` is a real villager (the player always exists)

`missingPlacements(objects, placements)` is its partner: it lists objects that have **no** placement. Together they mean "every object has exactly one placement".

### How cycles are found

`findCycles` (inside `placement.ts`) follows each object's `inside` chain once. It remembers where it has been in the current chain; if it reaches an object it has already seen in this chain, that is a loop, and it prints it like `placement cycle: obj:box is inside obj:cart is inside obj:box`. Objects already walked are marked finished so no chain is walked twice, which keeps the whole check linear in the number of objects.

## Derived views of placements

Because placements are the single truth, these come from them (see [05-villagers.md](05-villagers.md)):

- a villager's **inventory**: `inventoryOf` ([inventory.ts](../../src/sim/inventory.ts))
- a room's **visible objects**: `visibleObjectsAt` ([perception.ts](../../src/sim/perception.ts))

## The starter objects

15 objects with their placements are in [10-starter-content.md](10-starter-content.md). The key story piece: **the relic is inside the locked reliquary at the chapel**, and **Mara holds the key**.

## Rendering metadata (252)

Objects may also carry `modelKey` and `looks`. [ObjectLooksSchema](../../src/sim/object-look.ts) validates the five visual properties and their colour, material, light and named-child changes. Every starter object supplies a model key. These fields describe appearance only and are ignored by simulation rules. The [phase 18 guide](../18-object-rendering/00-overview.md) follows them into the renderer.
