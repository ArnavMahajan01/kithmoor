// Walkthroughs for the 02-world-model guides: the clock, places and routes, objects, villagers, the world value,
// events, perception, the tick, the starter village, and the shared helpers. Each runs the real sim functions.

import { starterLocationEdges, starterLocations } from "@content/locations";
import { STARTER_NPCS } from "@content/npcs";
import { starterObjects, starterPlacements } from "@content/objects";
import { createRng, restoreRng } from "@shared/rng";
import { hashText } from "@shared/hash";
import { err, ok } from "@shared/result";
import { locationId, nextId, npcId, objectId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { actorsAt } from "@sim/actors";
import { placeActor } from "@sim/actions/test-support";
import { advanceTime, formatTime, GameTimeSchema, timeOfDay, toTotalMinutes } from "@sim/clock";
import { appendEvent, eventsAfter, eventNumber } from "@sim/event-log";
import { inventoryOf } from "@sim/inventory";
import { checkInvariants } from "@sim/invariants";
import { buildLocationGraph } from "@sim/locations";
import { withHunger } from "@sim/npc-state";
import { findRoute } from "@sim/pathing";
import { markPerceived, perceive, visibleObjectsAt } from "@sim/perception";
import { renderPerception } from "@sim/perception-text";
import { contentsOf, locationOf, validatePlacements } from "@sim/placement";
import { dueThinkers, tick } from "@sim/scheduler";
import { snapshotWorld } from "@sim/snapshot";
import { scheduleNextThink } from "@sim/think-schedule";
import { createWorld } from "@sim/world";
import { starterWorldInput } from "@sim/test-world";
import { lines, namesOf, show, village } from "./kit";
import type { Walkthroughs } from "./types";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const CHAPEL = locationId("loc:chapel");
const RIVER = locationId("loc:river");

/** Tom says good morning to Mara in the chapel; Mara looks round. Used by several walkthroughs. */
function morningInTheChapel() {
  let world = placeActor(placeActor(village(), MARA, CHAPEL), TOM, CHAPEL);
  world = appendEvent(world, {
    type: "said",
    time: world.time,
    actorId: TOM,
    locationId: CHAPEL,
    text: "Morning, Mara.",
    toId: null,
  });
  const look = perceive(world, MARA);
  return { world, look, text: renderPerception(look, namesOf(world)) };
}

export const WORLD_MODEL: Walkthroughs = {
  "02-world-model/00-overview.md": {
    intro:
      "Follow one small moment through the world model: Tom says good morning to Mara in the chapel, and she takes it in.",
    run() {
      const start = village();
      const { world, look, text } = morningInTheChapel();
      const heard = markPerceived(world, MARA, look);
      const later = tick(heard, 30);
      return [
        {
          title: "The world is built from the content",
          world: start,
          text: "`createWorld` turns the content files (places, objects, villagers) into one plain value at Day 1, 06:00. Everyone starts at home.",
          code: ["src/sim/world.ts#createWorld"],
          show: lines(
            `time: ${formatTime(start.time)}`,
            ...STARTER_NPCS.map((p) => `${p.name}: ${start.npcs[p.id]?.location}`),
          ),
        },
        {
          title: "Tom speaks",
          world: world,
          text: "Saying something is an event. `appendEvent` gives it the next id and returns a new world; the old one is untouched.",
          code: ["src/sim/event-log.ts#appendEvent"],
          show: show(world.events.at(-1)),
        },
        {
          title: "Mara looks round",
          text: "`perceive` works out what Mara can see and hear right now: the people and things at the chapel, what she carries, and speech she hasn't heard yet.",
          code: ["src/sim/perception.ts#perceive"],
          show: show({
            people: look.actorsHere,
            objects: look.objectsHere,
            carrying: look.carrying,
            heard: look.heard.map((h) => h.text),
          }),
        },
        {
          title: "It becomes text for a prompt",
          text: "`renderPerception` writes the perception as the lines a villager's prompt will contain.",
          code: ["src/sim/perception-text.ts#renderPerception"],
          show: text,
        },
        {
          title: "She has now heard it",
          text: "`markPerceived` moves her listening cursor past the line, so the next look doesn't hear it again.",
          code: ["src/sim/perception.ts#markPerceived"],
          show: renderPerception(perceive(heard, MARA), namesOf(heard)).split("\n").at(-1) ?? "",
        },
        {
          title: "Time moves on, and the world is checked",
          world: later,
          text: "`tick` moves the clock and finishes what's due; `dueThinkers` says who should think. In dev builds every tick ends with the invariant check.",
          code: [
            "src/sim/scheduler.ts#tick",
            "src/sim/scheduler.ts#dueThinkers",
            "src/sim/invariants.ts#checkInvariants",
          ],
          show: lines(
            `now: ${formatTime(later.time)}`,
            `due to think: ${dueThinkers(later).join(", ") || "nobody"}`,
            `problems found: ${checkInvariants(later).length}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "Tom's line is added with `appendEvent`. What happens to the world value you passed in?",
        options: [
          "It is changed in place, with the new event pushed onto its list",
          "Nothing: a new world is returned and the old one stays as it was",
          "It is frozen so nobody else can change it",
        ],
        answer: 1,
        why: "Sim functions never change what they are given; they return a new world. That is what makes replays and comparisons easy.",
      },
      {
        q: "Why does Mara's second look say she heard nothing?",
        options: [
          "Tom's line was deleted after she heard it",
          "Speech only lasts one minute",
          "`markPerceived` moved her listening cursor past the line",
        ],
        answer: 2,
        why: "Each villager keeps `heardUpTo`, the last event they took in. Perception only reports speech after it.",
      },
    ],
  },

  "02-world-model/01-core-ideas.md": {
    intro:
      "Four of the core ideas, shown on the real code: pure functions, determinism, Result instead of throwing, and branded ids.",
    run() {
      const before = village();
      const after = tick(before, 60);
      const a = createRng(7);
      const b = createRng(7);
      const route = findRoute(before.graph, RIVER, locationId("loc:atlantis"));
      return [
        {
          title: "Pure functions: the input is never changed",
          world: after,
          text: "`tick` returns a new world. The world passed in still says 06:00.",
          code: ["src/sim/scheduler.ts#tick"],
          show: lines(
            `before: ${formatTime(before.time)}`,
            `after:  ${formatTime(after.time)}`,
            `same object? ${before === after}`,
          ),
        },
        {
          title: "Determinism: same seed, same numbers",
          text: "Randomness comes from a seeded generator, never `Math.random`. Two generators with seed 7 give the same sequence.",
          code: ["src/shared/rng.ts#createRng"],
          show: lines(
            `seed 7, first: ${[1, 2, 3].map(() => a.int(1, 100)).join(", ")}`,
            `seed 7, again: ${[1, 2, 3].map(() => b.int(1, 100)).join(", ")}`,
          ),
        },
        {
          title: "Expected failures are values, not crashes",
          text: "Asking for a route to a place that doesn't exist returns `{ ok: false, error }`. The caller decides what to do; nothing throws.",
          code: ["src/sim/pathing.ts#findRoute"],
          show: show(route),
        },
        {
          title: "Branded ids",
          text: "Ids carry their kind in the text (`npc:`, `obj:`, `loc:`) and in the type, so a villager id can't be passed where an object id is wanted. New ids come from counters kept in the world.",
          code: ["src/shared/ids.ts#nextId"],
          show: show(nextId("evt", before.counters)),
        },
        {
          title: "Checked at the door",
          text: "Data from outside (content, model replies, saves) is checked with a Zod schema once; after that the code trusts it. A bad time is refused with the reason.",
          show: show(
            GameTimeSchema.safeParse({ day: 0, minute: 1500 }).error?.issues.map(
              (i) => `${i.path.join(".")}: ${i.message}`,
            ),
          ),
        },
      ];
    },
    questions: [
      {
        q: "Why does the sim never call `Math.random`?",
        options: [
          "It is too slow",
          "So the same seed always gives the same run, which makes replays and tests exact",
          "Browsers don't support it in workers",
        ],
        answer: 1,
        why: "Determinism: all randomness comes from the seeded generator, whose state is saved in the world.",
      },
      {
        q: "`findRoute` is asked for a route to a place that doesn't exist. What happens?",
        options: [
          "It throws an error that crashes the game",
          "It returns an empty route",
          "It returns a Result with `ok: false` and a reason",
        ],
        answer: 2,
        why: "Expected failures are values (`Result`); throwing is kept for bugs in the code or the content.",
      },
    ],
  },

  "02-world-model/02-clock.md": {
    intro:
      "Game time is a day and a minute. Watch it turn into one number, move forward over midnight, and get a part of the day.",
    run() {
      const t = { day: 1, minute: 460 };
      const late = advanceTime({ day: 1, minute: 23 * 60 + 50 }, 25);
      return [
        {
          title: "A time is a day and a minute",
          text: "`GameTime` is `{ day, minute }`, minute 0 to 1439. `formatTime` writes it the way the transcript does.",
          code: ["src/sim/clock.ts#formatTime"],
          show: lines(show(t), formatTime(t)),
        },
        {
          title: "Everything becomes one number",
          text: "`toTotalMinutes` counts minutes since Day 1, 00:00. Comparing and adding times is then plain arithmetic.",
          code: ["src/sim/clock.ts#toTotalMinutes"],
          show: `${formatTime(t)} → ${toTotalMinutes(t)} minutes`,
        },
        {
          title: "Adding time crosses midnight by itself",
          text: "`advanceTime` adds minutes and turns the total back into a day and a minute with `fromTotalMinutes`.",
          code: ["src/sim/clock.ts#advanceTime", "src/sim/clock.ts#fromTotalMinutes"],
          show: `Day 1, 23:50 + 25 minutes → ${formatTime(late)}`,
        },
        {
          title: "Parts of the day",
          text: "`timeOfDay` names the part of the day, which villagers see in their prompt and routines use.",
          code: ["src/sim/clock.ts#timeOfDay"],
          show: [0, 300, 460, 720, 900, 1150]
            .map((m) => `${formatTime({ day: 1, minute: m })}: ${timeOfDay({ day: 1, minute: m })}`)
            .join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "What is Day 2, 00:10 as total minutes?",
        options: ["10", "1450", "2450"],
        answer: 1,
        why: "(2 − 1) × 1440 + 10 = 1450. Day 1 starts at 0.",
      },
      {
        q: "Why turn times into one number?",
        options: [
          "So comparing and adding is plain arithmetic, with midnight handled for free",
          "Because JSON can't store objects",
          "To save memory",
        ],
        answer: 0,
        why: "One number makes every comparison and addition simple; `fromTotalMinutes` turns it back.",
      },
    ],
  },

  "02-world-model/03-locations-and-pathing.md": {
    intro:
      "Places are joined by paths that take minutes. Build the village map and find the quickest route from the river to the chapel.",
    run() {
      const graph = buildLocationGraph(starterLocations, starterLocationEdges);
      if (!graph.ok) throw new Error(graph.error.join("; "));
      const route = findRoute(graph.value, RIVER, CHAPEL);
      const names = (ids: readonly string[]) =>
        ids.map((id) => graph.value.locations[id as never]?.name ?? id).join(" → ");
      return [
        {
          title: "Places and paths are data",
          text: "Each place has an id and a name; each path joins two places and takes some minutes. The content files list them.",
          show: lines(
            `${starterLocations.length} places, ${starterLocationEdges.length} paths`,
            ...starterLocationEdges.slice(0, 5).map((e) => `${e.from} ↔ ${e.to}: ${e.minutes} min`),
            "…",
          ),
        },
        {
          title: "Build the graph, checking it",
          text: "`buildLocationGraph` checks every path joins real places and builds a neighbour list per place, so routes are quick to find.",
          code: ["src/sim/locations.ts#buildLocationGraph"],
          show: show(graph.value.neighbors[RIVER]),
        },
        {
          title: "Find the quickest route",
          text: "`findRoute` runs Dijkstra's algorithm: always take the nearest unvisited place next, until the destination comes off the list.",
          code: ["src/sim/pathing.ts#findRoute"],
          show: route.ok
            ? `${names(route.value.steps)} = ${route.value.minutes} minutes`
            : route.error,
        },
        {
          title: "Walking uses it",
          text: "When a villager walks, the walk takes as long as this route; they arrive when the tick reaches that minute (see Walking).",
          code: ["src/sim/actions/move-to.ts#execMoveTo"],
        },
      ];
    },
    questions: [
      {
        q: "From the river, why does the route go through the well and the square rather than the forest edge and the farm?",
        options: [
          "Paths through the forest are blocked at night",
          "It is quicker: 23 minutes instead of 45",
          "The route always takes the fewest places",
        ],
        answer: 1,
        why: "Dijkstra's algorithm finds the least total minutes, not the fewest stops.",
      },
      {
        q: "What does `buildLocationGraph` do with a path to a place that doesn't exist?",
        options: [
          "Ignores the path quietly",
          "Creates the missing place",
          "Returns an error listing the problem",
        ],
        answer: 2,
        why: "Content problems are reported, all at once, before the world can be built.",
      },
    ],
  },

  "02-world-model/04-objects-and-placement.md": {
    intro:
      "Every object is somewhere: at a place, inside a container, or held. Ask the real world where the relic is and what the reliquary holds.",
    run() {
      const world = village();
      const relic = objectId("obj:relic");
      const reliquary = objectId("obj:reliquary");
      const basket = objectId("obj:basket");
      // Two containers, each inside the other: a loop.
      const bad = {
        ...world.placements,
        [reliquary]: { inside: basket },
        [basket]: { inside: reliquary },
      };
      const checked = validatePlacements(world.objects, bad);
      return [
        {
          title: "An object and its properties",
          world: world,
          text: "Objects have tags (`container`, `mystery`) and properties from a closed list (`open`, `locked`, `hidden`, `wet`…). Nothing outside the list can be set.",
          show: show(world.objects[reliquary]),
        },
        {
          title: "Where things are: placements",
          text: "One record says where each object is: `{ at: place }`, `{ inside: container }` or `{ heldBy: actor }`. Inventories are worked out from it, never stored twice.",
          show: show({ relic: world.placements[relic], reliquary: world.placements[reliquary] }),
        },
        {
          title: "Which place is the relic in?",
          text: "`locationOf` follows `inside` links up to a place (or to whoever holds it).",
          code: ["src/sim/placement.ts#locationOf"],
          show: show(locationOf(world, relic)),
        },
        {
          title: "What is inside the reliquary?",
          text: "`contentsOf` lists what is directly inside a container.",
          code: ["src/sim/placement.ts#contentsOf"],
          show: show(contentsOf(world, reliquary)),
        },
        {
          title: "Impossible placements are caught",
          text: "Put the reliquary inside the basket and the basket inside the reliquary: `validatePlacements` finds the loop.",
          code: ["src/sim/placement.ts#validatePlacements"],
          show: show(checked),
        },
        {
          title: "What can be seen",
          text: "`visibleObjectsAt` skips anything `hidden` and anything inside a closed container: the relic in the closed reliquary can't be seen.",
          code: ["src/sim/perception.ts#visibleObjectsAt"],
          show: show(visibleObjectsAt(world, CHAPEL)),
        },
      ];
    },
    questions: [
      {
        q: "Where is a villager's inventory stored?",
        options: [
          "In a list on the villager",
          "Nowhere: it is worked out from the placements (`heldBy`)",
          "In a separate inventory table",
        ],
        answer: 1,
        why: "One source of truth: placements say where everything is, and inventory is derived from them.",
      },
      {
        q: "Can a model invent a new property such as `glowing`?",
        options: [
          "Yes, any property name is accepted",
          "Only for mystery objects",
          "No: properties come from a closed vocabulary",
        ],
        answer: 2,
        why: "A closed list (invariant 9) means only known properties, with values of the right kind, can be set.",
      },
    ],
  },

  "02-world-model/05-villagers.md": {
    intro:
      "A villager is a profile (who they are, from content) plus state (where they are, needs, goals). Look at Tom both ways.",
    run() {
      const world = village();
      const profile = STARTER_NPCS.find((p) => p.id === TOM);
      const tom = world.npcs[TOM];
      const hungry = tom ? withHunger(tom, 140) : undefined;
      return [
        {
          title: "The profile: who Tom is",
          world: world,
          text: "Name, age, role, traits, how he speaks, his home and starting goals. Content data, the same every game.",
          show: show({
            name: profile?.name,
            role: profile?.role,
            traits: profile?.traits,
            speechStyle: profile?.speechStyle,
            home: profile?.homeId,
          }),
        },
        {
          title: "The state: how Tom is now",
          text: "Location, hunger and energy, goals, whether he's busy and until when, when he thinks next. This changes as the game runs.",
          code: ["src/sim/npc-state.ts#createNpcState"],
          show: show({
            location: tom?.location,
            hunger: tom?.hunger,
            energy: tom?.energy,
            goals: tom?.goals,
            busyUntil: tom?.busyUntil,
            nextThinkAt: tom?.nextThinkAt,
          }),
        },
        {
          title: "Stats stay in range",
          text: "`withHunger` clamps to 0–100, so a bug can't push hunger to 140.",
          code: ["src/sim/npc-state.ts#withHunger", "src/sim/npc-state.ts#clampStat"],
          show: `withHunger(tom, 140).hunger = ${hungry?.hunger}`,
        },
        {
          title: "Who is where",
          text: "`actorsAt` lists everyone at a place, villagers and the player alike (both are actors).",
          code: ["src/sim/actors.ts#actorsAt"],
          show: show(actorsAt(world, locationId("loc:square")).map((a) => a.id)),
        },
        {
          title: "What Mara carries",
          text: "`inventoryOf` reads the placements for everything held by her.",
          code: ["src/sim/inventory.ts#inventoryOf"],
          show: show(inventoryOf(world, MARA)),
        },
      ];
    },
    questions: [
      {
        q: "Tom's traits and speech style are…",
        options: [
          "part of his state, changing during the game",
          "part of his profile, fixed content",
          "chosen by the model each morning",
        ],
        answer: 1,
        why: "Profiles are content; state is what changes while the game runs.",
      },
      {
        q: "Who counts as an actor?",
        options: [
          "Only villagers",
          "Villagers and the player",
          "Anything that can move, including objects",
        ],
        answer: 1,
        why: "Actors are everyone who can act: the villagers and the player, with the same rules.",
      },
    ],
  },

  "02-world-model/06-world-state.md": {
    intro:
      "The whole game is one plain value. Build one from content, look at its fields, and take a frozen snapshot.",
    run() {
      const input = starterWorldInput(42);
      const world = createWorld(input);
      const snap = snapshotWorld(world, { freeze: true });
      let threw = "";
      try {
        (snap as { time: unknown }).time = { day: 9, minute: 0 };
      } catch (error) {
        threw = error instanceof Error ? error.message : String(error);
      }
      return [
        {
          title: "The input: content and a seed",
          text: "`createWorld` takes places, paths, objects, placements, villagers, use rules and a seed.",
          show: show({
            seed: input.seed,
            places: input.locations.length,
            objects: input.objects.length,
            villagers: input.npcs.length,
          }),
        },
        {
          title: "Create the world, checking everything",
          world: world,
          text: "It builds the graph, places everyone at home, checks placements, starts the clock at Day 1, 06:00 and saves the random generator's state. Bad content throws one error listing every problem.",
          code: [
            "src/sim/world.ts#createWorld",
            "src/sim/locations.ts#buildLocationGraph",
            "src/sim/placement.ts#validatePlacements",
          ],
          show: show(sortedKeys(world as unknown as Record<string, unknown>)),
        },
        {
          title: "Plain data only",
          text: "No classes, Maps or functions, so the world can be copied, saved as JSON and compared.",
          show: `JSON size: ${(JSON.stringify(world).length / 1024).toFixed(1)} KB`,
        },
        {
          title: "A frozen snapshot",
          text: "`snapshotWorld` deep-copies the world and (in dev) freezes it, so nothing outside the sim can change it by accident.",
          code: ["src/sim/snapshot.ts#snapshotWorld", "src/sim/snapshot.ts#deepFreeze"],
          show: threw ? `Trying to change it: ${threw}` : "Changing it had no effect.",
        },
      ];
    },
    questions: [
      {
        q: "What does `createWorld` do with content that has a path to a missing place?",
        options: [
          "Skips that path",
          "Throws one error listing every problem",
          "Returns a half-built world",
        ],
        answer: 1,
        why: "Bad content is a bug in the data, so it fails loudly at the start, listing everything wrong at once.",
      },
      {
        q: "Why keep the world as plain JSON-like data?",
        options: [
          "So it can be copied, saved and compared easily",
          "Because TypeScript requires it",
          "To make it faster than classes",
        ],
        answer: 0,
        why: "Plain data can be cloned, serialised, hashed and compared with deep equality.",
      },
    ],
  },

  "02-world-model/07-events.md": {
    intro:
      "Everything that happens is an event in the log. Add two and query the log the ways the sim does.",
    run() {
      let world = village();
      const start = eventNumber(world.events.at(-1)?.id ?? ("evt:0" as never));
      world = appendEvent(world, {
        type: "said",
        time: world.time,
        actorId: TOM,
        locationId: locationId("loc:cottage-tom"),
        text: "Another cold morning.",
        toId: null,
      });
      world = tick(world, 5);
      world = appendEvent(world, {
        type: "waited",
        time: world.time,
        actorId: ELDA,
        locationId: locationId("loc:cottage-elda"),
        minutes: 10,
        activity: "sweeping",
      });
      const after = eventsAfter(world, start);
      return [
        {
          title: "An event is a typed record",
          world: world,
          text: "Each kind (`said`, `moved`, `picked_up`, …) has its own fields, checked by a schema. Time, who did it and where are always there.",
          code: ["src/sim/event-log.ts#appendEvent"],
          show: show(world.events.find((e) => e.type === "said")),
        },
        {
          title: "Ids count up",
          text: "The log gives each event the next `evt:N`, from a counter in the world, so ids never repeat even when old events are dropped.",
          code: ["src/sim/event-log.ts#eventNumber"],
          show: after.map((e) => `${e.id}: ${e.type}`).join("\n"),
        },
        {
          title: "Asking what happened since",
          text: "`eventsAfter` gives everything after an event number. Memory, claim checks and the harness all keep such a cursor.",
          code: ["src/sim/event-log.ts#eventsAfter"],
          show: `${after.length} events after evt:${start}`,
        },
        {
          title: "The log has a limit",
          text: "The world keeps the most recent events (capped), so it doesn't grow for ever; what matters is turned into memories first.",
          show: "EVENT_LOG_CONFIG.maxEvents caps world.events; the harness writes every event to events.jsonl as well.",
        },
      ];
    },
    questions: [
      {
        q: "Why are events ordered by their number rather than by their time?",
        options: [
          "Several events can share a minute (or be stamped earlier, like an arrival); the number says the order they were added",
          "Times aren't stored on events",
          "Numbers are shorter to print",
        ],
        answer: 0,
        why: "The number is the order things were recorded, which is what cursors like `heardUpTo` need.",
      },
      {
        q: "What does every event have?",
        options: ["A text field", "A type, an id and a time", "A list of witnesses"],
        answer: 1,
        why: "Who saw it is worked out later (perception, memory); the event records what happened, when and where.",
      },
    ],
  },

  "02-world-model/08-perception.md": {
    intro:
      "What does Mara see and hear when Tom greets her in the chapel? Perceive, render, mark as heard.",
    run() {
      const { world, look, text } = morningInTheChapel();
      const after = markPerceived(world, MARA, look);
      const names = namesOf(world);
      return [
        {
          title: "Perceive",
          world: world,
          text: "`perceive` gathers the time and part of day, the place, the people there, the visible things, what she carries, and speech since her cursor.",
          code: ["src/sim/perception.ts#perceive"],
          show: show({
            time: look.time,
            timeOfDay: look.timeOfDay,
            location: look.location,
            actorsHere: look.actorsHere,
            objectsHere: look.objectsHere,
            carrying: look.carrying,
            heard: look.heard,
          }),
        },
        {
          title: "Only what can be seen",
          text: "`visibleObjectsAt` drops hidden things and the inside of closed containers, so the relic isn't in her view.",
          code: ["src/sim/perception.ts#visibleObjectsAt"],
          show: show(visibleObjectsAt(world, CHAPEL)),
        },
        {
          title: "Names, not ids",
          text: "`buildNames` maps ids to display names; the model only ever sees names.",
          code: ["src/sim/perception-text.ts#buildNames"],
          show: show({ [TOM]: names.actors[TOM], player: names.actors.player }),
        },
        {
          title: "Rendered for the prompt",
          text: "`renderPerception` writes the perception in a fixed layout.",
          code: ["src/sim/perception-text.ts#renderPerception"],
          show: text,
        },
        {
          title: "Heard once",
          text: "`markPerceived` stores how far she has listened (`heardUpTo`), so the same line isn't heard twice.",
          code: ["src/sim/perception.ts#markPerceived"],
          show: `heardUpTo before: ${world.npcs[MARA]?.heardUpTo} → after: ${after.npcs[MARA]?.heardUpTo}`,
        },
      ];
    },
    questions: [
      {
        q: "Elda is at home when Tom speaks in the chapel. Does she hear him?",
        options: [
          "Yes, everyone hears everything",
          "No: speech is only heard at the place it was said",
          "Only if she is due to think",
        ],
        answer: 1,
        why: "Perception only includes `said` events at the villager's own place.",
      },
      {
        q: "Why doesn't the relic appear in Mara's view?",
        options: [
          "It is hidden inside the closed reliquary",
          "Mara can't see mystery objects",
          "It is in another place",
        ],
        answer: 0,
        why: "Things inside a closed container (and hidden things) are not visible.",
      },
    ],
  },

  "02-world-model/09-time-and-thinking.md": {
    intro:
      "Move time forward, see who is due to think, schedule the next think, and let the invariant checker catch a broken world.",
    run() {
      const start = village();
      let world = start;
      for (const id of [MARA, TOM, ELDA]) world = scheduleNextThink(world, id, "thought");
      const before = dueThinkers(world);
      const later = tick(world, 30);
      const broken = {
        ...later,
        player: { ...later.player, location: locationId("loc:atlantis") },
      };
      return [
        {
          title: "At the start, everyone is due",
          world: start,
          text: "`dueThinkers` lists villagers whose think time has come and who aren't busy, waiting on the model, or in a conversation.",
          code: ["src/sim/scheduler.ts#dueThinkers"],
          show: `06:00 due: ${dueThinkers(start).join(", ")}`,
        },
        {
          title: "After a thought, the next one is set",
          text: "`scheduleNextThink` sets when each villager thinks next: 30 minutes after a thought, straight away when spoken to or when a plan ends.",
          code: ["src/sim/think-schedule.ts#scheduleNextThink"],
          show: `after scheduling, due now: ${before.join(", ") || "nobody"}`,
        },
        {
          title: "Time moves on",
          world: later,
          text: "`tick` moves the clock, changes needs, finishes walks and actions, runs the mystery's timeline and director, and queues bedtime reflections.",
          code: ["src/sim/scheduler.ts#tick"],
          show: `${formatTime(later.time)} due: ${dueThinkers(later).join(", ") || "nobody"}`,
        },
        {
          title: "Impossible states are caught",
          text: "`checkInvariants` lists every rule the world breaks. Put the player somewhere that doesn't exist:",
          code: ["src/sim/invariants.ts#checkInvariants"],
          show: checkInvariants(broken).join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "Does `tick` ever call a language model?",
        options: [
          "Yes, for each villager due",
          "No: it only moves time and says who is due; the mind loop asks the model",
          "Only at night",
        ],
        answer: 1,
        why: "The sim never calls a model. Whoever runs the loop asks `dueThinkers` and decides what to do.",
      },
      {
        q: "Mara is spoken to. When does she think next?",
        options: ["In 30 minutes", "Straight away (gap 0)", "Tomorrow morning"],
        answer: 1,
        why: "`spoken_to` has a gap of 0 minutes in `THINK_SCHEDULE`.",
      },
    ],
  },

  "02-world-model/10-starter-content.md": {
    intro:
      "The actual village is data: ten places, the paths between them, the objects and where they start, and the villagers.",
    run() {
      const world = village();
      return [
        {
          title: "The places",
          text: "Ten places, from the square to the cottages, each with a name and a description.",
          show: starterLocations.map((l) => `${l.id}: ${l.name}`).join("\n"),
        },
        {
          title: "The objects and where they start",
          text: "Every object starts somewhere: at a place, inside something, or held.",
          show: starterObjects
            .slice(0, 10)
            .map((o) => `${o.name}: ${JSON.stringify(starterPlacements[o.id])}`)
            .join("\n"),
        },
        {
          title: "The villagers",
          text: "Three villagers in phase 0, each a profile in `src/content/npcs/`.",
          show: STARTER_NPCS.map((p) => `${p.name}, ${p.age}, ${p.role}`).join("\n"),
        },
        {
          title: "Content becomes a world",
          world: world,
          text: "The starter world is just `createWorld` with this content; the checks run on it like on any content.",
          code: [
            "tools/shared/starter-world.ts#createStarterWorld",
            "src/sim/world.ts#createWorld",
          ],
          show: `problems: ${checkInvariants(world).length}`,
        },
      ];
    },
    questions: [
      {
        q: "To add a new villager, what do you change?",
        options: [
          "Add a profile file in src/content/npcs/ (data)",
          "Add a new class in src/sim",
          "Edit the decision prompt",
        ],
        answer: 0,
        why: "Content is data (invariant 10): no new code paths for new villagers, places or objects.",
      },
      {
        q: "How many villagers are in the phase 0 village?",
        options: ["Three", "Ten", "One"],
        answer: 0,
        why: "Mara, Tom and Elda; the full cast of ten comes in phase 30.",
      },
    ],
  },

  "02-world-model/11-shared-helpers.md": {
    intro:
      "Small tools used everywhere: ids, Result, sorted keys, the seeded random generator, and text hashing.",
    run() {
      const rng = createRng(42);
      const first = [rng.int(1, 6), rng.int(1, 6)];
      const saved = rng.state();
      const nextA = rng.int(1, 6);
      const nextB = restoreRng(saved).int(1, 6);
      return [
        {
          title: "Ids from counters",
          text: "`nextId` hands out the next id for a prefix and returns the new counters (it changes nothing).",
          code: ["src/shared/ids.ts#nextId"],
          show: show(nextId("rumor", { rumor: 4 })),
        },
        {
          title: "Result",
          text: "`ok(value)` and `err(error)` make results for expected failures.",
          show: show([ok(3), err("no route")]),
        },
        {
          title: "The seeded generator can be saved and resumed",
          text: "`state()` saves its position; `restoreRng` continues the same sequence. The world keeps it in `rngState`.",
          code: ["src/shared/rng.ts#createRng", "src/shared/rng.ts#restoreRng"],
          show: lines(
            `two dice: ${first.join(", ")}`,
            `next: ${nextA}, and from the saved state: ${nextB}`,
          ),
        },
        {
          title: "Stable order",
          text: "`sortedKeys` sorts keys so loops over records always go in the same order on every machine.",
          code: ["src/shared/records.ts#sortedKeys", "src/shared/records.ts#compareStrings"],
          show: show(sortedKeys({ "npc:tom": 1, "npc:elda": 2, "npc:mara": 3 })),
        },
        {
          title: "Hashing text",
          text: "`hashText` gives a short fingerprint of text, the same on every machine (used for caches and the world hash).",
          code: ["src/shared/hash.ts#hashText", "src/shared/hash.ts#hashNumber"],
          show: `hashText("Mara baked bread") = ${hashText("Mara baked bread")}`,
        },
      ];
    },
    questions: [
      {
        q: "Why sort keys before looping over a record?",
        options: [
          "It is faster",
          "So every run goes in the same order, keeping the sim deterministic",
          "JavaScript requires it",
        ],
        answer: 1,
        why: "Same order every time means same results every time.",
      },
      {
        q: "What does `restoreRng(state)` give you?",
        options: [
          "A new random sequence",
          "The same sequence, continuing from where the state was saved",
          "The seed it started from",
        ],
        answer: 1,
        why: "That is how a saved world keeps its randomness exact.",
      },
    ],
  },

  "02-world-model/12-file-map-and-glossary.md": {
    intro:
      "A tour of where things live: the rules in src/sim, the data in src/content, the small tools in src/shared, and the tools.",
    run() {
      const world = village();
      const later = tick(world, 60);
      return [
        {
          title: "src/content: the data",
          text: "Places, objects, villagers and use rules, as typed data checked by the sim's schemas.",
          code: ["tools/shared/starter-world.ts#createStarterWorld"],
          show: `${starterLocations.length} places, ${starterObjects.length} objects, ${STARTER_NPCS.length} villagers`,
        },
        {
          title: "src/sim: the rules",
          world: later,
          text: "Pure, deterministic functions over the world: the clock, places, objects, events, perception, the tick.",
          code: ["src/sim/world.ts#createWorld", "src/sim/scheduler.ts#tick"],
          show: `${formatTime(world.time)} → ${formatTime(later.time)}`,
        },
        {
          title: "src/shared: small tools",
          text: "Ids, Result, the seeded generator, hashing, the logger, env.",
          code: ["src/shared/ids.ts#nextId", "src/shared/rng.ts#createRng"],
          show: show(nextId("mem", {})),
        },
        {
          title: "tools/: outside the game",
          text: "The demo, the viewer, the guide map, the harness. They may use everything; nothing in src/ uses them.",
          code: ["tools/sim-cli/runner.ts#runSim"],
          show: "npm run demo · npm run viewer · npm run guides · npm run sim",
        },
      ];
    },
    questions: [
      {
        q: "Where would a new kind of object property be added?",
        options: [
          "In src/content",
          "In the closed vocabulary in src/sim/properties.ts",
          "In the prompt",
        ],
        answer: 1,
        why: "Properties are a closed vocabulary in the sim; content can only use what is listed.",
      },
      {
        q: "May code in src/sim import from src/minds?",
        options: ["Yes", "No: the sim must stay pure; lint forbids it", "Only for types"],
        answer: 1,
        why: "The import boundaries keep the sim free of models, the network and rendering.",
      },
    ],
  },
};
