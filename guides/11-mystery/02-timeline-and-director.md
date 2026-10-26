# The Timeline and the Director

Covers: specs 177–180. Files: [sim/mystery/scene.ts](../../src/sim/mystery/scene.ts), [timeline.ts](../../src/sim/mystery/timeline.ts), [progress.ts](../../src/sim/mystery/progress.ts), [sim/director/](../../src/sim/director/). Last updated: 2026-10-16.

## Scenes: things nobody in the village did

Some things in a mystery happen without a villager doing them: a stranger arrives, a stone shifts after rain. They are **scenes**: a `scene` event (`kind` `arrive`, `say` or `reveal`; `text`; for `say`, a `speaker` from outside the village; `source` `timeline` or `director`). A scene has **no `actorId`**; the schema forbids one, so no villager is ever recorded as doing it.

`playScene(world, scene)` makes one happen now: the event at its place, its property change if any (closed vocabulary only), and its facts learned (source `witnessed`) by everyone there, villagers and the player. Witnesses remember it like any event; a scene adds 4 to its importance. `describeEvent` tells it the same from every viewpoint: `The bishop's agent said: "…"`, or the text itself.

A scene never moves a villager, never speaks for one, and never decides anything for one.

## The timeline (spec 177)

A seed's `timeline` lists fixed events: `{ id, at, kind, locationId, text, speaker?, teaches?, change? }`. The tick runs them (`runTimeline`): each happens **once**, at the first tick at or after its time, in time order, as a scene; its id goes into `world.mystery.timelineDone`. A tick that jumps past one still plays it, at the tick's time (the log never goes back in time), so the harness should tick in small steps.

The relic's timeline:

| When | Where | What |
|---|---|---|
| Day 3, 10:00 | The Tavern | `arrive`: a stranger in the grey coat of the bishop's household asks after the chapel |
| Day 3, 10:05 | The Tavern | `say`, the bishop's agent: "I've come about the chapel's relic. The bishop wants it valued before the sale. Where is the keeper?" Teaches: the agent came to value the relic |

## Progress (spec 178)

`mysteryProgress(world)` is `{ known, total, fraction }`: the solution's required facts the player holds, out of all of them. The tick calls `recordProgress`, which keeps one entry per day in `world.mystery.progress`, today's kept up to date, so it ends up holding where the player stood at the end of each day.

## Stalls (spec 179)

`isStalled(world)` is true when the player knows no more required facts now than at the end of the day **2 days ago**, and it is **after day 2** (the first days are the player's own). Not without a record from then, not without a mystery, not once the run is over. The numbers are in `DIRECTOR_CONFIG` ([config.ts](../../src/sim/director/config.ts)).

## Nudges (spec 180)

When stuck, the director exposes **one clue a day through the world**. The ways are data in the seed (`nudges`), each for one fact:

| Kind | What happens | Relic example |
|---|---|---|
| `reveal` | A scene at a place that changes a property and teaches the fact to anyone there | After the night's rain the loose stone at the well has shifted; the relic is no longer `hidden` |
| `approach` | A villager **who knows the fact** gets a pinned goal for today, first in their list: "Go and find the newcomer at *place* today". Taken back the next day | Tom (the lantern); Elda (the argument, the key) |
| `scene` | Something witnessable at a place later today (it joins the timeline), teaching the fact | none in the relic seed |

`nudge(world, rng)` takes the required facts the player lacks that have a nudge that can be done now (a reveal not already done; an approach for a villager who knows the fact and has room for a goal), picks one fact with the world's random generator, does its first nudge, and logs it in `world.mystery.nudgeLog`. At most one a day.

`runDirector(world)`, called by every tick: takes back yesterday's approach goals (`expireDirectorPins`), then, if stalled, at 07:00 or later, and not yet nudged today, makes a nudge and saves the generator's state into the world, so the same run always nudges the same way.

The director never makes a villager say anything. An approach only gives a reason to go somewhere; what they say there is up to them, and checked like any speech.

A scene nudge with Mara kneeling at the well at dusk was drafted and left out: it would show a villager doing something she never decided.

## Named cast arrivals (376)

A timeline `arrive` can carry an optional `npcId`. The mystery application stages that future arrival off-map; the due event activates that actor at its location, sets the first observable time/speech cursor and emits the ordinary scene once. Anonymous arrivals such as the bishop's agent keep their original behavior. `seedProblems` validates the NPC reference. See the [full-cast guide](../30-full-cast/00-overview.md) for presence, saves and tests.
