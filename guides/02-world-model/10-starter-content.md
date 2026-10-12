# The Starter Content (the actual village)

Covers: specs 030, 036, 039, 065. Files: [src/content/locations.ts](../../src/content/locations.ts), [src/content/objects.ts](../../src/content/objects.ts), [src/content/npcs/](../../src/content/npcs). Checked by: [starter-locations.test.ts](../../src/sim/starter-locations.test.ts), [starter-objects.test.ts](../../src/sim/starter-objects.test.ts), [starter-npcs.test.ts](../../src/sim/starter-npcs.test.ts). Also the aliases and routines added in specs 100 and 108. Last updated: 2026-10-12.

## What it is

The phase 0 village as **data**: 10 places, 11 paths, 15 objects, 3 villagers, and 13 rules for using things ([listed here](../03-actions/05-using-things.md)). There is no logic in these files (rule 10: new content is data, not new code). Each exports typed constants and lists; the sim's schemas check them in tests.

Places and objects also have optional **aliases** (other names, such as "the pub" for the tavern or "key" for the chapel key) so the words a model writes can be understood ([name resolution](../05-npc-decisions/03-names-to-actions.md)); no alias is shared by two places or two objects, which a test checks. Each villager has a **routine** of habits through the day (for example Tom: fishing by dawn, selling fish at midday, the tavern in the evening, asleep at night).

Each place, object, and villager also has an exported **id constant** (`SQUARE`, `RELIC`, `MARA`, …), so other content can refer to them without mistyping a string.

## The map

Everything hangs off the square. Numbers are walking minutes. Tom's Cottage, the River, and Forest Edge each appear twice because they can be reached two ways.

```
VILLAGE SQUARE
├─ 5 ─ The Tavern ─ 5 ─ Elda's Cottage
├─ 5 ─ The Well ─┬─ 10 ─ The River ─┬─ 5 ─ Tom's Cottage
│                │                  └─ 12 ─ Forest Edge
│                └─ 8 ─ Tom's Cottage
├─ 8 ─ The Chapel ─ 5 ─ Mara's Cottage
└─ 15 ─ The Farm ─ 10 ─ Forest Edge
```

The drawn version (with the same paths on a map) is on the viewer page: [viewer.md](../dev-tools/viewer.md).

| Path | Minutes |
|---|---|
| Square ↔ Tavern | 5 |
| Square ↔ Well | 5 |
| Square ↔ Chapel | 8 |
| Square ↔ Farm | 15 |
| Well ↔ River | 10 |
| Well ↔ Tom's Cottage | 8 |
| River ↔ Tom's Cottage | 5 |
| River ↔ Forest Edge | 12 |
| Farm ↔ Forest Edge | 10 |
| Chapel ↔ Mara's Cottage | 5 |
| Tavern ↔ Elda's Cottage | 5 |

Every place can be reached from the square (tested). Indoors: tavern, chapel, and the three cottages.

## The villagers

| Villager | Role | Traits | Home | Notes |
|---|---|---|---|---|
| **Mara** | Chapel keeper | careful, proud, soft-spoken, dutiful | Beside the chapel | Holds the chapel key |
| **Tom** | Fisherman | chatty, early riser, observant, easygoing | On the riverbank | Notices things |
| **Elda** | Tavern owner | sharp-tongued, shrewd, nosy, loyal to her regulars | Behind the tavern | Hears every rumor |

Each has a speech style, a 250–280 character backstory, and three starting goals. **There are no secrets yet**; the mystery seed adds them later. The test checks backstories don't mention the relic. The cottages were placed to match these roles (they were first drawn before the cast existed; see the note in [030's progress record](../../context/progress/030-starter-locations.md)).

## The objects and where they start

| Object | Properties | Starts |
|---|---|---|
| Saint's Relic (`obj:relic`) | value 100 | **inside** the reliquary |
| Reliquary (`obj:reliquary`) | container (capacity 2), `locked`, `open: false`, `heavy` | at the Chapel |
| Chapel Key (`obj:chapel-key`) | | **held by Mara** |
| Candle | flammable, lit, 12 uses left | Chapel |
| Prayer Book | flammable | Chapel |
| Fishing Rod | length 3 m | Tom's Cottage |
| Rope | tieable, length 3 m, tag `rope` | Farm |
| Shovel | dirty, tag `digging` | Farm |
| Bucket | dry (`wet: false`), tieable | Well |
| Lantern | flammable, not lit | Tavern |
| Basket | container (capacity 4) | Tavern |
| Loaf of Bread | edible | **inside** the basket |
| Ale Mug | | Tavern |
| Kitchen Knife | sharp | Tavern |
| Child's Ring | **hidden**, value 5 | The River |

Two things worth knowing:

- The relic, the reliquary and the chapel key are tagged `mystery` ([memory](../07-memory/01-memories-and-observations.md)).
- Each villager has light starting relationships with the other two, drawn from their backstories; the player starts as a stranger to all ([relationships](../07-memory/04-relationships.md)).
- The **relic** is locked away and not visible to anyone in the chapel until the reliquary is opened. The relic's chapel placement is a starting point; the mystery seed will change it later.
- The **ring** is `hidden` in the river and nothing in the rules can reveal it (the referee can change properties, but a hidden thing is not "here" for it, so it cannot reveal it either). It is there for the "look for the child's ring" idea.

## How to add content

1. **A place:** add a `Location` to `starterLocations` and at least one path in `starterLocationEdges` in [locations.ts](../../src/content/locations.ts). The tests require every place to be reachable from the square, so an unconnected place fails. Give it a spot on the viewer map in [layout.ts](../../tools/viewer/layout.ts) (otherwise it appears on the fallback circle).
2. **An object:** add it to `starterObjects` using only vocabulary properties, and give it an entry in `starterPlacements`. The tests require exactly one placement per object.
3. **A use rule:** add it to `starterUseRules` in [use-rules.ts](../../src/content/use-rules.ts) ([how](../03-actions/05-using-things.md)).
4. **A villager:** add a profile file under `src/content/npcs/`, add the id in `ids.ts`, and list it in `STARTER_NPCS`. Backstory max 600 characters, 6 traits.
5. Run `npm run check`. The content tests check the schemas, uniqueness, reachability, placement consistency, and that anything held or located refers to something real.

There is also a project skill for this: `add-content` (in `.claude/skills/`).
