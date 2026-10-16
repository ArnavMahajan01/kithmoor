// Walkthroughs for the 03-actions guides: the seven actions, refusals, walking, handling things, speaking and
// waiting, using things, the executor and plans, needs and event text. Each runs the real actions.

import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { performAction } from "@sim/actions/executor";
import { checkMoveTo, execMoveTo } from "@sim/actions/move-to";
import { setPlan } from "@sim/actions/plan-state";
import { reject } from "@sim/actions/rejection";
import { holding, placeActor } from "@sim/actions/test-support";
import type { Action } from "@sim/actions/types";
import { matchUseRule } from "@sim/actions/use-match";
import { formatTime } from "@sim/clock";
import { describeEvent } from "@sim/event-text";
import { inventoryOf } from "@sim/inventory";
import { applyNeeds } from "@sim/needs";
import { visibleObjectsAt } from "@sim/perception";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { added, lines, namesOf, show, told, village } from "./kit";
import type { Walkthroughs } from "./types";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const CHAPEL = locationId("loc:chapel");
const WELL = locationId("loc:well");
const TAVERN = locationId("loc:tavern");
const KEY = objectId("obj:chapel-key");
const RELIQUARY = objectId("obj:reliquary");
const RELIC = objectId("obj:relic");
const LANTERN = objectId("obj:lantern");
const BUCKET = objectId("obj:bucket");

/** Runs an action and returns the new world, what happened in words, and the refusal if there was one. */
function doing(world: WorldState, actor: Parameters<typeof performAction>[1], action: Action) {
  const outcome = performAction(world, actor, action);
  return {
    world: outcome.world,
    said: outcome.rejection
      ? `✗ ${outcome.rejection.message}`
      : told(outcome.world, outcome.events),
    events: outcome.events,
  };
}

/** Lets time run on a minute at a time until `actor` is free (or `limit` minutes pass). */
function untilFree(world: WorldState, actor: typeof MARA, limit = 120): WorldState {
  let next = world;
  for (let i = 0; i < limit && next.npcs[actor]?.busyUntil !== null; i++) next = tick(next, 1);
  return next;
}

export const ACTIONS: Walkthroughs = {
  "03-actions/00-overview.md": {
    intro:
      "Mara opens the reliquary and takes the relic: every step is one of the seven actions, through one front door.",
    run() {
      let world = placeActor(village(), MARA, CHAPEL);
      const unlock = doing(world, MARA, { type: "use", objectId: KEY, targetId: RELIQUARY });
      world = untilFree(unlock.world, MARA);
      const open = doing(world, MARA, { type: "use", objectId: RELIQUARY });
      world = untilFree(open.world, MARA);
      const take = doing(world, MARA, { type: "pick_up", objectId: RELIC });
      const refused = doing(untilFree(take.world, MARA), MARA, {
        type: "pick_up",
        objectId: RELIQUARY,
      });
      return [
        {
          title: "Everything goes through performAction",
          text: "Villagers and the player act only through `performAction`: it checks the actor can act, runs the action's check, then carries it out and records events.",
          code: [
            "src/sim/actions/executor.ts#performAction",
            "src/sim/actions/common.ts#checkCanAct",
          ],
          show: "performAction(world, actor, { type: 'use', objectId: 'obj:chapel-key', targetId: 'obj:reliquary' })",
        },
        {
          title: "Use the key on the reliquary",
          world: unlock.world,
          text: "`use` finds the first rule that fits (a key on a locked container) and makes its property changes.",
          code: ["src/sim/actions/use.ts#execUse"],
          show: unlock.said,
        },
        {
          title: "Open it",
          world: open.world,
          text: "Now unlocked, using the reliquary itself fits the open-container rule.",
          code: ["src/sim/actions/use.ts#execUse"],
          show: open.said,
        },
        {
          title: "Take the relic",
          world: take.world,
          text: "With the reliquary open the relic can be seen, so `pick_up` is allowed. It is now held by Mara (a placement, not a list).",
          code: ["src/sim/actions/pick-up.ts#execPickUp"],
          show: lines(take.said, `Mara carries: ${inventoryOf(take.world, MARA).join(", ")}`),
        },
        {
          title: "The world says no, with a reason",
          world: refused.world,
          text: "Trying to pick up the reliquary itself is refused: the refusal is a value with a message, recorded as an event.",
          code: ["src/sim/actions/pick-up.ts#checkPickUp", "src/sim/actions/rejection.ts#reject"],
          show: refused.said,
        },
      ];
    },
    questions: [
      {
        q: "How does a villager's decision change the world?",
        options: [
          "The model edits the world directly",
          "Only as actions through `performAction`, which checks them first",
          "Through the referee every time",
        ],
        answer: 1,
        why: "One front door: every action is checked by code before anything changes (invariant 2).",
      },
      {
        q: "Why could Mara take the relic only after opening the reliquary?",
        options: [
          "She needed the key in her hand",
          "Things inside a closed container can't be seen or reached",
          "The relic was too heavy",
        ],
        answer: 1,
        why: "`pick_up` needs the thing to be within reach and visible; a closed container hides what's inside.",
      },
    ],
  },

  "03-actions/01-actions-and-rejections.md": {
    intro:
      "The seven actions, and what happens when the world refuses one: a typed rejection with a sentence.",
    run() {
      const world = village();
      const nowhere = doing(world, TOM, { type: "move_to", to: locationId("loc:atlantis") });
      const there = doing(world, TOM, { type: "move_to", to: locationId("loc:cottage-tom") });
      const far = doing(world, TOM, { type: "pick_up", objectId: RELIC });
      const sample = reject("not_present", { who: "Mara" });
      return [
        {
          title: "Seven actions",
          text: "`move_to`, `pick_up`, `drop`, `give`, `say`, `use`, `wait`. Everything any villager or the player can do is one of these.",
          show: '{ type: "move_to", to: "loc:well" }\n{ type: "pick_up", objectId: "obj:bucket" }\n{ type: "say", text: "Morning!" }',
        },
        {
          title: "Somewhere that doesn't exist",
          world: nowhere.world,
          text: "The check fails and nothing changes except a refusal event, so the villager remembers trying.",
          code: [
            "src/sim/actions/executor.ts#performAction",
            "src/sim/actions/move-to.ts#checkMoveTo",
          ],
          show: nowhere.said,
        },
        {
          title: "Already there",
          text: "Walking to where you are is refused too, with its own message.",
          code: ["src/sim/actions/move-to.ts#checkMoveTo"],
          show: there.said,
        },
        {
          title: "Something in another place",
          world: far.world,
          text: "Tom can't pick up the relic from his cottage.",
          code: ["src/sim/actions/pick-up.ts#checkPickUp"],
          show: far.said,
        },
        {
          title: "A rejection is a code and a sentence",
          text: "`reject(code, details)` fills in a fixed message. The code list is closed, so every refusal has a known, readable reason.",
          code: ["src/sim/actions/rejection.ts#reject"],
          show: show(sample),
        },
      ];
    },
    questions: [
      {
        q: "What is recorded when an action is refused?",
        options: [
          "Nothing at all",
          "An `action_rejected` event with the reason, so the villager remembers trying",
          "An error in the log file only",
        ],
        answer: 1,
        why: "Refusals are events marked memorable; the villager learns 'I tried X but Y'.",
      },
      {
        q: "Why are rejection codes a closed list?",
        options: [
          "So every refusal has a known code and a readable message",
          "To save memory",
          "Because the model picks the code",
        ],
        answer: 0,
        why: "A closed list means every refusal can be explained in words, and tests can check each one.",
      },
    ],
  },

  "03-actions/02-walking.md": {
    intro:
      "Tom walks from his cottage to the well. The walk takes the route's minutes; the clock finishes it.",
    run() {
      const world = village();
      const route = checkMoveTo(world, TOM, WELL);
      const set = execMoveTo(world, TOM, WELL);
      if (!set.ok) throw new Error(set.error.message);
      const busyUntil = set.value.world.npcs[TOM]?.busyUntil;
      const halfway = tick(set.value.world, 2);
      const arrived = untilFree(set.value.world, TOM);
      return [
        {
          title: "Check: is there a route?",
          text: "`checkMoveTo` finds the route (or a refusal).",
          code: ["src/sim/actions/move-to.ts#checkMoveTo", "src/sim/pathing.ts#findRoute"],
          show: show(route),
        },
        {
          title: "Set off",
          world: set.value.world,
          text: "`execMoveTo` records `moved` and makes Tom busy until he arrives. He is still at home: the walk isn't done yet.",
          code: ["src/sim/actions/move-to.ts#execMoveTo", "src/sim/actions/common.ts#startBusy"],
          show: lines(
            told(set.value.world, set.value.events),
            `busy until ${busyUntil ? formatTime(busyUntil) : "?"}`,
            `location: ${set.value.world.npcs[TOM]?.location}`,
          ),
        },
        {
          title: "Part way there",
          world: halfway,
          text: "Two minutes later he is still on the way: location doesn't change during a walk.",
          code: ["src/sim/scheduler.ts#tick"],
          show: `${formatTime(halfway.time)}: ${halfway.npcs[TOM]?.location}`,
        },
        {
          title: "The tick finishes the walk",
          world: arrived,
          text: "When the clock reaches his arrival time, `completeAction` → `completeMoveTo` puts him at the well and records `arrived` at the minute he got there.",
          code: [
            "src/sim/actions/complete.ts#completeAction",
            "src/sim/actions/move-to.ts#completeMoveTo",
          ],
          show: lines(
            `${formatTime(arrived.time)}: ${arrived.npcs[TOM]?.location}`,
            told(arrived, added(set.value.world, arrived)),
          ),
        },
      ];
    },
    questions: [
      {
        q: "Tom sets off on a 13-minute walk. Where is he after 2 minutes?",
        options: [
          "Halfway, at a place on the route",
          "Still at the place he left",
          "Already there",
        ],
        answer: 1,
        why: "Location changes once, when the walk completes; until then he is busy walking.",
      },
      {
        q: "Who finishes the walk?",
        options: ["The villager's next decision", "The tick, when the time is up", "The player"],
        answer: 1,
        why: "`tick` completes every action whose time is up, in order.",
      },
    ],
  },

  "03-actions/03-handling-things.md": {
    intro: "Elda picks up the lantern at the tavern, hands it to Tom, and Tom puts it down.",
    run() {
      let world = placeActor(placeActor(village(), ELDA, TAVERN), TOM, TAVERN);
      const pick = doing(world, ELDA, { type: "pick_up", objectId: LANTERN });
      world = untilFree(pick.world, ELDA);
      const give = doing(world, ELDA, { type: "give", objectId: LANTERN, to: TOM });
      const drop = doing(give.world, TOM, { type: "drop", objectId: LANTERN });
      const giveAgain = doing(drop.world, ELDA, { type: "give", objectId: LANTERN, to: TOM });
      return [
        {
          title: "Pick up",
          world: pick.world,
          text: "The lantern is here and visible, and Elda has room: it becomes held by her.",
          code: ["src/sim/actions/pick-up.ts#checkPickUp", "src/sim/actions/pick-up.ts#execPickUp"],
          show: lines(pick.said, `placement: ${show(pick.world.placements[LANTERN])}`),
        },
        {
          title: "Give",
          world: give.world,
          text: "Giving needs both people at the same place and the thing in the giver's hands. It takes no time.",
          code: ["src/sim/actions/give.ts#checkGive", "src/sim/actions/give.ts#execGive"],
          show: lines(give.said, `Tom carries: ${inventoryOf(give.world, TOM).join(", ")}`),
        },
        {
          title: "Drop",
          world: drop.world,
          text: "Dropping puts it at the place (or into a container).",
          code: ["src/sim/actions/drop.ts#execDrop"],
          show: lines(drop.said, `placement: ${show(drop.world.placements[LANTERN])}`),
        },
        {
          title: "Can't give what you don't hold",
          world: giveAgain.world,
          text: "Elda no longer holds the lantern, so giving it again is refused.",
          code: ["src/sim/actions/give.ts#checkGive"],
          show: giveAgain.said,
        },
      ];
    },
    questions: [
      {
        q: "After Elda gives Tom the lantern, what changed in the world?",
        options: [
          "Its placement became `{ heldBy: npc:tom }`",
          "It was copied into Tom's inventory list",
          "A new lantern object was made",
        ],
        answer: 0,
        why: "Placements are the one record of where things are; inventories are read from them.",
      },
      {
        q: "Which takes game time?",
        options: ["Give", "Drop", "Pick up (one minute)"],
        answer: 2,
        why: "Pick up takes a minute; give and drop take none.",
      },
    ],
  },

  "03-actions/04-speaking-and-waiting.md": {
    intro:
      "Mara says something very long, then waits far longer than allowed: both are trimmed by the rules.",
    run() {
      const world = village();
      const long = `I need to tell you something. ${"It is about the chapel. ".repeat(20)}`;
      const said = doing(world, MARA, { type: "say", text: long });
      const event = said.events.find((e) => e.type === "said");
      const waited = doing(world, TOM, { type: "wait", minutes: 400, activity: "mending nets" });
      const done = untilFree(waited.world, TOM, 300);
      return [
        {
          title: "Say is always allowed",
          world: said.world,
          text: "Speech never needs anything; it is heard by whoever is at the place.",
          code: ["src/sim/actions/say.ts#execSay"],
          show: said.said.slice(0, 160) + "…",
        },
        {
          title: "Cut to 280 characters",
          text: "Speech is trimmed to `SAY_MAX_CHARS` (280), so one line can't flood a prompt.",
          code: ["src/sim/actions/common.ts#clipText"],
          show: `${long.length} characters asked, ${event?.type === "said" ? event.text.length : 0} kept`,
        },
        {
          title: "Wait is clamped",
          world: waited.world,
          text: "A wait is 5 to 240 minutes; asking for 400 gives 240. The label says what they're doing meanwhile.",
          code: ["src/sim/actions/wait.ts#execWait"],
          show: lines(
            waited.said,
            `busy until ${formatTime(waited.world.npcs[TOM]?.busyUntil ?? waited.world.time)}`,
          ),
        },
        {
          title: "Finishing",
          world: done,
          text: "When the time is up, the tick ends the wait and Tom is free (and due to think again).",
          code: ["src/sim/actions/complete.ts#completeAction"],
          show: `${formatTime(done.time)}: busy ${done.npcs[TOM]?.busyUntil === null ? "no" : "yes"}`,
        },
      ];
    },
    questions: [
      {
        q: "A villager asks to wait 400 minutes. What happens?",
        options: ["It is refused", "It is clamped to 240 minutes", "It waits 400 minutes"],
        answer: 1,
        why: "`WAIT_MINUTES` is 5–240; values outside are clamped rather than refused.",
      },
      {
        q: "Why does `wait` take an activity label?",
        options: [
          "So others see what they're doing ('mending nets') instead of just 'waiting'",
          "The model requires it",
          "To pick an animation",
        ],
        answer: 0,
        why: "Perception and events show the activity, which makes villagers' days readable.",
      },
    ],
  },

  "03-actions/05-using-things.md": {
    intro:
      "Opening the reliquary with the real use rules: the key unlocks it, then using it opens it, and the relic comes into view.",
    run() {
      let world = placeActor(village(), MARA, CHAPEL);
      const before = visibleObjectsAt(world, CHAPEL);
      const subject = (id: typeof KEY) => ({
        tags: world.objects[id]?.tags ?? [],
        properties: world.objects[id]?.properties ?? {},
      });
      const rule = matchUseRule(world.useRules, subject(KEY), {
        ...subject(RELIQUARY),
        changeable: true,
      });
      const unlock = doing(world, MARA, { type: "use", objectId: KEY, targetId: RELIQUARY });
      world = untilFree(unlock.world, MARA);
      const open = doing(world, MARA, { type: "use", objectId: RELIQUARY });
      const after = visibleObjectsAt(open.world, CHAPEL);
      const nothing = doing(untilFree(open.world, MARA), MARA, {
        type: "use",
        objectId: objectId("obj:prayer-book"),
        targetId: RELIQUARY,
      });
      return [
        {
          title: "Rules are data",
          text: "Each rule says when it applies (tags and exact property values on the thing and its target) and what it changes. The first rule that fits wins.",
          show: lines(
            `${world.useRules.length} rules, tried in this order:`,
            world.useRules.map((r) => r.id).join(", "),
          ),
        },
        {
          title: "Find the rule",
          text: "`matchUseRule` tries the rules in order: key + locked container fits `unlock-container`.",
          code: ["src/sim/actions/use-match.ts#matchUseRule"],
          show: show(rule, 600),
        },
        {
          title: "Unlock",
          world: unlock.world,
          text: "`execUse` records `used` and one `property_changed` per property that actually changed.",
          code: ["src/sim/actions/use.ts#checkUse", "src/sim/actions/use.ts#execUse"],
          show: unlock.said,
        },
        {
          title: "Open, and the relic appears",
          world: open.world,
          text: "Using the unlocked reliquary opens it; what's inside is now visible.",
          code: ["src/sim/actions/use.ts#execUse", "src/sim/perception.ts#visibleObjectsAt"],
          show: lines(
            open.said,
            `visible before: ${before.join(", ")}`,
            `visible after:  ${after.join(", ")}`,
          ),
        },
        {
          title: "No rule fits: nothing happens",
          world: nothing.world,
          text: 'Using the prayer book on the reliquary fits no rule, so it is refused with "Nothing happens." (Later, in phase 06, a villager\'s odd idea like this can go to the referee instead.)',
          code: ["src/sim/actions/use.ts#execUse"],
          show: nothing.said,
        },
      ];
    },
    questions: [
      {
        q: "Two rules could both fit. Which one is used?",
        options: ["The more specific one", "The first one in the list", "Both"],
        answer: 1,
        why: "Rules are tried in list order and the first that fits wins, so specific rules go first.",
      },
      {
        q: "Can a use rule set a property that isn't in the vocabulary?",
        options: ["Yes", "No: `UseRuleSchema` rejects it", "Only for mystery objects"],
        answer: 1,
        why: "Invariant 9: only properties from the closed vocabulary, with values of the right kind.",
      },
    ],
  },

  "03-actions/06-executor-and-plans.md": {
    intro:
      "Tom gets a plan of three steps: walk to the well, pick up the bucket, fill it. The tick runs it step by step.",
    run() {
      let world = setPlan(village(), TOM, [
        { type: "move_to", to: WELL },
        { type: "pick_up", objectId: BUCKET },
        { type: "use", objectId: BUCKET },
      ]);
      const planned = world.npcs[TOM]?.plan.length ?? 0;
      const start = world;
      const log: string[] = [];
      for (
        let i = 0;
        i < 40 && ((world.npcs[TOM]?.plan.length ?? 0) > 0 || world.npcs[TOM]?.busyUntil !== null);
        i++
      ) {
        const next = tick(world, 1);
        const fresh = added(world, next).filter((e) => e.actorId === TOM);
        if (fresh.length) log.push(`${formatTime(next.time)}  ${told(next, fresh)}`);
        world = next;
      }
      const blocked = setPlan(start, TOM, [
        { type: "pick_up", objectId: BUCKET },
        { type: "move_to", to: WELL },
      ]);
      const stopped = tick(blocked, 1);
      return [
        {
          title: "A plan is a list of actions",
          text: "`setPlan` stores up to five actions. The villager isn't asked to think while a plan is running.",
          code: ["src/sim/actions/plan-state.ts#setPlan"],
          show: `${planned} steps queued for Tom`,
        },
        {
          title: "The tick starts the next step when he's free",
          world: world,
          text: "`advancePlans` runs each free villager's next step through `performAction`, the same door as everything else.",
          code: [
            "src/sim/actions/plan.ts#advancePlans",
            "src/sim/actions/plan.ts#advancePlan",
            "src/sim/actions/executor.ts#performAction",
          ],
          show: log.join("\n"),
        },
        {
          title: "Done",
          text: "With the plan empty and Tom free, he is due to think again.",
          show: `bucket: ${show(world.placements[BUCKET])}, wet: ${String(world.objects[BUCKET]?.properties.wet)}`,
        },
        {
          title: "A refused step ends the plan",
          world: stopped,
          text: "Pick up the bucket from his cottage? It isn't there, so that step is refused and the rest of the plan is dropped.",
          code: ["src/sim/actions/plan.ts#advancePlan"],
          show: lines(
            ...added(blocked, stopped).map((e) =>
              e.type === "action_rejected"
                ? `${told(stopped, [e])} Why: ${e.reason}`
                : told(stopped, [e]),
            ),
            `steps left: ${stopped.npcs[TOM]?.plan.length ?? 0}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "A plan's second step is refused. What happens to the third?",
        options: [
          "It runs anyway",
          "It is dropped: the plan ends",
          "It waits until the second can be done",
        ],
        answer: 1,
        why: "A refusal ends the plan, and the villager will think again with the refusal in mind.",
      },
      {
        q: "How do plan steps run?",
        options: [
          "Directly, skipping the checks",
          "Through `performAction`, like any action",
          "Through the model again",
        ],
        answer: 1,
        why: "There is one front door; plans are just actions queued for later.",
      },
    ],
  },

  "03-actions/07-needs-and-event-text.md": {
    intro:
      "Hunger and tiredness change with time, and every event can be read as a sentence from anyone's point of view.",
    run() {
      const world = village();
      const tom = world.npcs[TOM];
      if (!tom) throw new Error("no Tom");
      const later = applyNeeds(tom, world.time, { day: 1, minute: 14 * 60 });
      // Asleep means in the middle of a wait whose activity is "sleeping".
      const asleep = performAction(world, TOM, {
        type: "wait",
        minutes: 240,
        activity: "sleeping",
      }).world;
      const sleeper = asleep.npcs[TOM] ?? tom;
      const sleeping = applyNeeds(sleeper, world.time, { day: 1, minute: 10 * 60 });
      const gave = performAction(
        holding(placeActor(placeActor(world, MARA, TAVERN), PLAYER, TAVERN), MARA, LANTERN),
        MARA,
        { type: "give", objectId: LANTERN, to: PLAYER },
      );
      const event = gave.events[0];
      const names = namesOf(gave.world);
      return [
        {
          title: "Eight hours awake",
          text: "`applyNeeds` raises hunger and lowers energy with time, at the rates in `NEEDS`.",
          code: ["src/sim/needs.ts#applyNeeds"],
          show: `06:00 → 14:00: hunger ${tom.hunger} → ${later.hunger}, energy ${tom.energy} → ${later.energy}`,
        },
        {
          title: "Sleeping restores energy",
          text: "During a wait whose activity is sleeping, energy goes up instead.",
          code: ["src/sim/needs.ts#isSleeping", "src/sim/actions/wait.ts#execWait"],
          show: `asleep 06:00 → 10:00: energy ${tom.energy} → ${sleeping.energy}, hunger ${tom.hunger} → ${sleeping.hunger}`,
        },
        {
          title: "Every tick applies it",
          text: "The tick updates every villager's needs before anything else.",
          code: ["src/sim/scheduler.ts#tick"],
        },
        {
          title: "An event as a sentence, from three points of view",
          world: gave.world,
          text: "`describeEvent` writes the same event for a neutral narrator, for the giver, and for the one receiving.",
          code: ["src/sim/event-text.ts#describeEvent"],
          show: event
            ? lines(
                `narrator: ${describeEvent(event, names, null)}`,
                `Mara:     ${describeEvent(event, names, MARA)}`,
                `player:   ${describeEvent(event, names, PLAYER)}`,
              )
            : "",
        },
      ];
    },
    questions: [
      {
        q: "Where are the hunger and energy rates kept?",
        options: [
          "Spread through the code",
          "In one place: `NEEDS` in needs.ts",
          "In each villager's profile",
        ],
        answer: 1,
        why: "All the rates are in one config object, so they're easy to tune.",
      },
      {
        q: "Why can `describeEvent` say 'you'?",
        options: [
          "It takes a viewpoint: the actor reading it",
          "It always speaks to the player",
          "The model rewrites it",
        ],
        answer: 0,
        why: "Memories and prompts use the villager's own viewpoint; the transcript uses none.",
      },
    ],
  },
};
