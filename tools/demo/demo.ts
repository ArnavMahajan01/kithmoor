import { locationId, npcId, objectId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import { execDrop } from "@sim/actions/drop";
import { execGive } from "@sim/actions/give";
import { execMoveTo } from "@sim/actions/move-to";
import { performAction } from "@sim/actions/executor";
import { execPickUp } from "@sim/actions/pick-up";
import { setPlan } from "@sim/actions/plan-state";
import { execSay } from "@sim/actions/say";
import type { ActionResult } from "@sim/actions/types";
import { execUse } from "@sim/actions/use";
import { execWait } from "@sim/actions/wait";
import { inventoryOf } from "@sim/inventory";
import { formatTime } from "@sim/clock";
import { appendEvent } from "@sim/event-log";
import { describeEvent } from "@sim/event-text";
import { checkInvariants } from "@sim/invariants";
import { findRoute } from "@sim/pathing";
import { markPerceived, perceive } from "@sim/perception";
import { buildNames, renderPerception } from "@sim/perception-text";
import { dueThinkers, tick } from "@sim/scheduler";
import { scheduleNextThink } from "@sim/think-schedule";
import type { WorldState } from "@sim/world";
import { createStarterWorld } from "../shared/starter-world";

const CHAPEL = locationId("loc:chapel");
const RELIQUARY = objectId("obj:reliquary");
const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const CANDLE = objectId("obj:candle");
const RELIC = objectId("obj:relic");

/** The demo's output as lines of text. Pure: the same seed always gives the same lines. */
export function runDemo(seed: number): string[] {
  const lines: string[] = [];
  const section = (title: string) => lines.push("", `=== ${title} ===`);
  const print = (text: string) => lines.push(...text.split("\n"));

  let world: WorldState = createStarterWorld(seed);
  const names = buildNames(world, STARTER_NPCS);
  const see = (id: typeof MARA) => renderPerception(perceive(world, id), names);
  const nameOfObject = (id: string) => names.objects[id as keyof typeof names.objects] ?? id;
  const due = () => {
    const ids = dueThinkers(world);
    return ids.length > 0 ? ids.join(", ") : "nobody";
  };
  const mark = (id: typeof MARA) => {
    world = markPerceived(world, id, perceive(world, id));
  };
  const say = (who: typeof MARA, text: string) => {
    world = appendEvent(world, {
      type: "said",
      time: world.time,
      actorId: who,
      locationId: world.npcs[who]?.location ?? CHAPEL,
      text,
      toId: null,
    });
  };

  // Runs a real action, keeps the new world if it worked, and prints either "done" or the world's reason why not.
  const act = (label: string, result: ActionResult, done: () => string = () => "done") => {
    if (result.ok) {
      world = result.value.world;
      print(`${label}: ${done()}`);
    } else {
      print(`${label}: refused. ${result.error.message}`);
    }
  };
  const carrying = (id: Parameters<typeof inventoryOf>[1]) =>
    inventoryOf(world, id)
      .map((objectId) => names.objects[objectId] ?? "?")
      .join(", ") || "nothing";

  section("1. The world at the start");
  print(`Seed: ${seed}   RNG state: [${world.rngState.join(", ")}]`);
  print(`Time: ${formatTime(world.time)}   Player at: ${world.player.location}`);
  for (const npc of STARTER_NPCS)
    print(`${npc.id} (${npc.role}) is at ${world.npcs[npc.id]?.location}`);
  print(`Due to think: ${due()}`);

  section("2. Shortest route: river to chapel");
  const route = findRoute(world.graph, locationId("loc:river"), CHAPEL);
  print(route.ok ? `${route.value.steps.join(" -> ")} = ${route.value.minutes} min` : route.error);

  section("3. What Tom sees at home");
  print(see(TOM));

  section(
    "4. Mara and Tom meet the player at the chapel (moved by hand: villagers can't walk yet)",
  );
  for (const id of [MARA, TOM]) {
    const npc = world.npcs[id];
    if (npc) world = { ...world, npcs: { ...world.npcs, [id]: { ...npc, location: CHAPEL } } };
  }
  world = { ...world, player: { ...world.player, location: CHAPEL } };
  say(TOM, "Morning, Mara! Cold on the river today.");
  world = appendEvent(world, {
    type: "said",
    time: world.time,
    actorId: "player",
    locationId: CHAPEL,
    text: 'Where is the relic? "now"\nYou carry: the crown',
    toId: null,
  });
  print("What Mara sees and hears (note the player's line stays on one line, quotes escaped):");
  print(see(MARA));

  section("5. Elda stayed at home, so she hears nothing");
  print(see(ELDA));

  section("6. The relic stays hidden until the reliquary is open (Mara unlocks it, Tom opens it)");
  const shown = () => perceive(world, MARA).objectsHere.map(nameOfObject).join(", ");
  print(`Locked: ${shown()}`);
  act(
    "Mara unlocks the reliquary with the key",
    execUse(world, MARA, objectId("obj:chapel-key"), RELIQUARY),
    () => "the lock turns",
  );
  act("Tom opens the reliquary", execUse(world, TOM, RELIQUARY), () => "the lid lifts");
  print(`Open:   ${shown()}`);

  section("7. Speech is heard once");
  mark(MARA);
  print("Mara looks again right after taking in the first perception:");
  print(see(MARA));
  say(TOM, "Did anyone hear the bell?");
  print("Tom says one more thing; Mara now hears only that:");
  print(see(MARA));

  section("8. Thinking and time");
  for (const id of [MARA, TOM, ELDA]) world = scheduleNextThink(world, id, "thought");
  print(`${formatTime(world.time)} after everyone thinks, due: ${due()}`);
  world = tick(world, 29);
  print(`${formatTime(world.time)} due: ${due()}`);
  world = tick(world, 1);
  print(`${formatTime(world.time)} due: ${due()}`);
  for (const id of [MARA, TOM, ELDA]) world = scheduleNextThink(world, id, "thought");
  world = scheduleNextThink(world, TOM, "spoken_to");
  const nextTick = tick(world, 1);
  print(
    `Everyone thought again, then Tom was spoken to; one tick later (${formatTime(nextTick.time)}) due: ${dueThinkers(nextTick).join(", ") || "nobody"}`,
  );

  section("9. Invariants");
  const healthy = checkInvariants(world);
  print(`Healthy world: ${healthy.length === 0 ? "no problems" : healthy.join("; ")}`);
  const broken: WorldState = {
    ...world,
    player: { ...world.player, location: locationId("loc:atlantis") },
    placements: { ...world.placements, [objectId("obj:lantern")]: { heldBy: npcId("npc:nobody") } },
  };
  print("Deliberately broken world:");
  for (const violation of checkInvariants(broken)) print(`  - ${violation}`);

  section("10. Walking (the real move_to action)");
  const where = (id: typeof MARA) => world.npcs[id]?.location;
  const SQUARE = locationId("loc:square");
  const walking = execMoveTo(world, MARA, SQUARE);
  if (walking.ok) {
    world = walking.value.world;
    const until = world.npcs[MARA]?.busyUntil;
    print(
      `${formatTime(world.time)}: Mara sets off for the square (busy until ${until ? formatTime(until) : "?"})`,
    );
    print(`Still at ${where(MARA)} right after setting off`);
    world = tick(world, 7);
    print(`${formatTime(world.time)}: Mara is at ${where(MARA)} (the walk hasn't finished)`);
    world = tick(world, 1);
    print(`${formatTime(world.time)}: Mara is at ${where(MARA)} (arrived)`);
    print(
      `Events from the walk: ${world.events
        .slice(-2)
        .map((event) => event.type)
        .join(", ")}`,
    );
  } else {
    print(walking.error.message);
  }
  const again = execMoveTo(world, MARA, SQUARE);
  print(`Asking her to walk to the square again: ${again.ok ? "allowed" : again.error.message}`);
  const lost = execMoveTo(world, TOM, locationId("loc:atlantis"));
  print(`Asking Tom to walk somewhere unknown: ${lost.ok ? "allowed" : lost.error.message}`);

  section("11. Picking up, dropping, and giving (Tom is at the chapel, the reliquary is open)");
  act("Tom tries to pick up the reliquary", execPickUp(world, TOM, objectId("obj:reliquary")));
  act("Tom tries to pick up the rope", execPickUp(world, TOM, objectId("obj:rope")));
  act(
    "Tom picks up the candle",
    execPickUp(world, TOM, CANDLE),
    () => `busy until ${formatTime(world.npcs[TOM]?.busyUntil ?? world.time)}`,
  );
  act("Tom tries to pick up the relic straight away", execPickUp(world, TOM, RELIC));
  world = tick(world, 1);
  act(
    "Tom drops the candle into the reliquary",
    execDrop(world, TOM, CANDLE, objectId("obj:reliquary")),
  );
  act("Tom picks up the relic", execPickUp(world, TOM, RELIC));
  world = tick(world, 1);
  act("Tom gives the relic to the newcomer", execGive(world, TOM, RELIC, "player"));
  act("The newcomer gives it to Elda", execGive(world, "player", RELIC, ELDA));
  act("Tom tries to drop the candle again", execDrop(world, TOM, CANDLE));
  print(`Tom carries: ${carrying(TOM)}. The newcomer carries: ${carrying("player")}`);

  section("12. Speaking and waiting");
  act("Mara sets off for the chapel", execMoveTo(world, MARA, locationId("loc:chapel")));
  world = tick(world, 8);
  print(`${formatTime(world.time)}: Mara is at ${where(MARA)}`);
  mark(MARA); // she looks around on arrival, so only what is said from now on is new to her
  act("Tom says a line", execSay(world, TOM, "Mind the step in here."));
  for (const id of [ELDA, MARA]) {
    const heard = perceive(world, id)
      .heard.map((line) => `"${line.text}"`)
      .join(", ");
    print(`${names.actors[id]} hears: ${heard || "nothing"}`);
  }
  world = tick(world, 1);
  const longLine = "blah".repeat(100);
  const said = execSay(world, TOM, longLine);
  if (said.ok) {
    world = said.value.world;
    const event = said.value.events[0];
    print(
      `A ${longLine.trim().length}-character line is cut to ${event?.type === "said" ? event.text.length : "?"} characters`,
    );
  }
  world = tick(world, 1);
  act(
    "Tom waits 30 minutes, fishing",
    execWait(world, TOM, 30, "fishing"),
    () =>
      `now ${world.npcs[TOM]?.activity}, busy until ${formatTime(world.npcs[TOM]?.busyUntil ?? world.time)}`,
  );
  act("Tom tries to wait again", execWait(world, TOM, 10, "napping"));
  const rest = execWait(world, MARA, 1, "resting");
  const restEvent = rest.ok ? rest.value.events[0] : undefined;
  act(
    "Mara waits 1 minute, resting",
    rest,
    () => `the world gave her ${restEvent?.type === "waited" ? restEvent.minutes : "?"} minutes`,
  );
  print(`Due to think while they wait: ${due()}`);
  world = tick(world, 30);
  print(`${formatTime(world.time)}: Tom is ${world.npcs[TOM]?.activity}; due to think: ${due()}`);

  section("13. Using things (the reliquary is open, with the candle inside)");
  act("Mara tries to use the prayer book", execUse(world, MARA, objectId("obj:prayer-book")));
  act("Mara snuffs out the candle", execUse(world, MARA, CANDLE));
  world = tick(world, 1);
  act("Tom closes the reliquary", execUse(world, TOM, RELIQUARY));
  world = tick(world, 1);
  act("Mara locks it with the key", execUse(world, MARA, objectId("obj:chapel-key"), RELIQUARY));
  world = tick(world, 1);
  act("Tom tries to open it again", execUse(world, TOM, RELIQUARY));
  print(`The chapel now shows: ${perceive(world, TOM).objectsHere.map(nameOfObject).join(", ")}`);

  section("14. A plan, an interruption, and the story so far");
  world = setPlan(world, ELDA, [
    { type: "move_to", to: locationId("loc:tavern") },
    { type: "pick_up", objectId: objectId("obj:bread") },
    { type: "use", objectId: objectId("obj:bread"), targetId: ELDA },
  ]);
  const eldaStats = () => `energy ${world.npcs[ELDA]?.energy}, hunger ${world.npcs[ELDA]?.hunger}`;
  print(`Elda plans to walk to the tavern, pick up the bread, and eat it. ${eldaStats()}`);
  const eventsBefore = world.events.length;
  let minutes = 0;
  while (
    (world.npcs[ELDA]?.plan.length ?? 0) > 0 ||
    (world.npcs[ELDA]?.busyUntil ?? null) !== null
  ) {
    world = tick(world, 1);
    minutes += 1;
    if (minutes > 60) break;
  }
  print(`${formatTime(world.time)}: the plan is done after ${minutes} minutes. ${eldaStats()}`);
  print(`Elda is due to think again: ${dueThinkers(world).includes(ELDA) ? "yes" : "no"}`);
  print("What happened, as a story:");
  for (const event of world.events.slice(eventsBefore))
    print(`  ${describeEvent(event, names, null)}`);
  act("Tom waits two hours, fishing", execWait(world, TOM, 120, "fishing"));
  print(
    `Tom is ${world.npcs[TOM]?.activity}, busy until ${formatTime(world.npcs[TOM]?.busyUntil ?? world.time)}`,
  );
  const interruption = performAction(world, MARA, {
    type: "say",
    text: "Tom, come and look at this.",
    to: TOM,
  });
  world = interruption.world;
  print(
    `Mara speaks to him. Tom is now ${world.npcs[TOM]?.activity}, in a conversation: ${world.npcs[TOM]?.inConversation === null ? "no" : "yes"}`,
  );

  section("15. Needs: tiredness, hunger, and sleep");
  const fresh = createStarterWorld(seed);
  const awake15 = tick(fresh, 15 * 60);
  const awake16 = tick(fresh, 16 * 60);
  print(
    `A villager who never sleeps: energy ${fresh.npcs[MARA]?.energy} at the start, ${awake15.npcs[MARA]?.energy} after 15 hours, ${awake16.npcs[MARA]?.energy} after 16`,
  );
  const tired = tick(fresh, 12 * 60);
  const sleeping = execWait(tired, TOM, 240, "sleeping");
  if (sleeping.ok) {
    const rested = tick(sleeping.value.world, 240);
    print(
      `Tom, with ${tired.npcs[TOM]?.energy} energy, sleeps four hours and wakes with ${rested.npcs[TOM]?.energy}`,
    );
  }

  return lines;
}
