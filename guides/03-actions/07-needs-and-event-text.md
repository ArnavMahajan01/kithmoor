# Needs and Event Text

Covers: specs 069, 070. Files: [needs.ts](../../src/sim/needs.ts), [event-text.ts](../../src/sim/event-text.ts). Tests: [needs.test.ts](../../src/sim/needs.test.ts), [event-text.test.ts](../../src/sim/event-text.test.ts). The thought and thinking lines were extended in 107 and 111; see the [decision transcript](../05-npc-decisions/05-the-mind-loop.md). Last updated: 2026-10-10.

## Needs: tiredness and hunger (`needs.ts`)

Each villager has `energy` and `hunger`, both 0 to 100 (energy 100 is fully rested; hunger 0 is full). As game time passes they change, so a villager has reasons to eat and rest.

### The rates (all in one place)

`NEEDS` in [needs.ts](../../src/sim/needs.ts):

| Setting | Value | Effect |
|---|---|---|
| `energyLossPerHour` | 5 | Energy falls 5 an hour while awake, so a villager with 80 who never sleeps is out of energy after **16 hours** |
| `hungerGainPerHour` | 6 | Hunger rises 6 an hour, asleep or awake |
| `sleepRestorePerHour` | 12 | Energy rises 12 an hour while sleeping |

Nothing bad happens at 0 or 100 yet: no death, sickness, or penalties.

### Sleeping

A **wait whose activity is `sleeping`** (any capital letters, any spaces around it) restores energy for as long as it lasts. If a tick lasts longer than the sleep, energy is restored for the part that was sleep and lost again for the rest. Any other activity ("resting", "fishing") does not restore energy.

### Eating

Eating is not in `needs.ts`: it is the `eat-food` use rule, which lowers hunger by 40 and uses the bread up ([using things](05-using-things.md)).

### Why the arithmetic looks the way it does

Fractions of a point would make ticking in pieces differ slightly from ticking once (rounding drift), and the simulation must be exactly repeatable. So the code works in **whole points calculated from total minutes since the start of the game**:

```
points gained between two moments = floor(rate × later / 60) − floor(rate × earlier / 60)
```

Add the pieces of any split and the middle terms cancel, so 20 + 25 minutes gives exactly what 45 minutes does. The tests tick one minute at a time for hours and compare with a single big tick.

### Where it runs

At the start of every `tick`, using each villager's state from *before* anything finishes ([the tick order](06-executor-and-plans.md)). The player has no needs. The invariant checker reports a villager whose energy or hunger leaves 0–100 or is not a number.

## Event text: events as sentences (`event-text.ts`)

`describeEvent(event, names, viewpoint)` turns any event into one readable sentence, for transcripts, memories, and the viewer's event list. There is no model involved: it is plain text built from the event's own fields.

### The viewpoint

The viewpoint is whose eyes the sentence is told through (an actor, or `null` for a neutral narrator):

| Event | Neutral | The one who did it (Mara) | The recipient (Tom) |
|---|---|---|---|
| picked up | Mara picked up the candle. | You picked up the candle. | Mara picked up the candle. |
| gave | Mara gave the candle to Tom. | You gave the candle to Tom. | Mara gave you the candle. |
| said (to Tom) | Mara said to Tom: "Good morning." | You said to Tom: "Good morning." | Mara said to you: "Good morning." |
| moved | Mara set off for Village Square (8 minutes). | You set off for … | Mara set off for … |
| used | Mara used the chapel key on the reliquary. | You unlock the reliquary with the chapel key. | Mara used the chapel key on the reliquary. |
| rejected | Mara could not pick something up. | You could not pick something up: The candle isn't here. | Mara could not pick something up. |
| thought | Mara thought: "…" (and, for a decision, her intent and plan on indented lines) | You thought: "…" | Mara seemed lost in thought. |
| began / finished thinking | Mara began to think. · Mara finished thinking. | You began to think. | Mara began to think. |

Points to note:

- For a **use**, the one who did it gets the rule's own message (already in the second person); everyone else gets a third-person version. The reason for a refusal and the content of a private thought are told only to the one they belong to (and to the neutral narrator used for transcripts and debugging).
- **Speech is quoted JSON-style**, so a line containing quotes or new lines stays one line and can't pose as something else.
- Property changes read like facts about the object: "The reliquary is no longer locked.", "The lantern became lit.", "The ring's value changed from 5 to 7."
- A name that isn't known becomes "someone", "something", or "somewhere" instead of a raw id.
- The function is exhaustive over event types: adding an event type without describing it won't compile.

### Where it's used

The viewer's **Recent events** panel and the demo's "story" lines. Later, the memory and minds phases will use it to turn what happened into text a villager can remember.
