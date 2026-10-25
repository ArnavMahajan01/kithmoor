import { guardSecretSpeech } from "@minds/secret-speech";
// Walkthroughs for the 11-mystery guides: the stolen relic seed, the timeline and the director, and the accusation
// and ending. Real mystery code; the player's clues are handed over directly (as if told) to keep each example short.

import {
  KEY_ON_MARAS_BELT,
  LANTERN_AT_MIDNIGHT,
  MARA_ARGUED_AGENT,
  RELIC_UNDER_WELL,
  STOLEN_RELIC,
} from "@content/mysteries/stolen-relic";
import { locationId, npcId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { placeActor } from "@sim/actions/test-support";
import { formatTime, toTotalMinutes } from "@sim/clock";
import { isStalled } from "@sim/director/stall";
import { learn } from "@sim/knowledge/knowledge";
import { judgeAccusation, missingEvidence } from "@sim/mystery/accusation";
import { abandonMystery, endingSummary } from "@sim/mystery/ending";
import { checkSolvable } from "@sim/mystery/solvable";
import { mysteryProgress } from "@sim/mystery/progress";
import { personaNoteOf } from "@sim/mystery/persona";
import { MysterySeedSchema } from "@sim/mystery/types";
import { applyPlayerCommand } from "@sim/player/commands";
import { dueThinkers, tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { added, cast, lines, namesOf, relicVillage, show, told } from "./kit";
import type { Walkthroughs } from "./types";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const WELL = locationId("loc:well");

/** Moves the clock on to `day` at `minute`, an hour at a time, so the timeline and the director act when they should. */
function skipTo(world: WorldState, day: number, minute: number): WorldState {
  let next = world;
  const target = toTotalMinutes({ day, minute });
  for (let now = toTotalMinutes(next.time); now < target; now = toTotalMinutes(next.time)) {
    next = tick(next, Math.min(60, target - now));
  }
  return next;
}

/** Day 1: the player hears three of the four needed facts (as if Tom and Elda told them). */
function threeClues(): WorldState {
  let world = relicVillage();
  world = learn(world, PLAYER, LANTERN_AT_MIDNIGHT, TOM);
  world = learn(world, PLAYER, MARA_ARGUED_AGENT, npcId("npc:elda"));
  return learn(world, PLAYER, KEY_ON_MARAS_BELT, TOM);
}

const progress = (world: WorldState) => {
  const p = mysteryProgress(world);
  return `${p.known}/${p.total} needed facts`;
};

export const MYSTERY: Walkthroughs = {
  "11-mystery/00-overview.md": {
    intro:
      "The stolen relic, start to solved: three clues on day 1, two quiet days, the director's nudge, and an accusation judged by code.",
    run() {
      const start = relicVillage();
      const day1 = threeClues();
      const waiting = placeActor(skipTo(day1, 3, 6 * 60 + 50), PLAYER, WELL);
      const nudged = skipTo(waiting, 3, 7 * 60);
      const accused = applyPlayerCommand(nudged, { type: "accuse", npc: MARA, factIds: [] });
      return [
        {
          title: "One data file holds the truth",
          text: "`applyMysterySeed` adds the facts, who knows and hides what, where the relic is (hidden under the well), and the solution.",
          code: ["src/sim/mystery/apply.ts#applyMysterySeed"],
          show: show({
            title: start.mystery?.title,
            culprit: start.mystery?.solution.culprit,
            needed: start.mystery?.solution.requiredFactIds,
          }),
        },
        {
          title: "Day 1: three clues",
          world: day1,
          text: "Tom and Elda tell the player what they really know. Progress is measured as needed facts held.",
          code: [
            "src/sim/mystery/progress.ts#mysteryProgress",
            "src/sim/mystery/progress.ts#recordProgress",
          ],
          show: progress(day1),
        },
        {
          title: "Two days with nothing new",
          world: waiting,
          text: "On day 3 the player is no further on than at the end of day 1: stuck.",
          code: ["src/sim/director/stall.ts#isStalled"],
          show: `${formatTime(waiting.time)}: stalled? ${isStalled(waiting)}`,
        },
        {
          title: "The director nudges, through the world",
          world: nudged,
          text: "From 07:00 it does one thing: here the only missing fact has a `reveal`, so the stone at the well shifts and the relic glints. Whoever is there sees it.",
          code: [
            "src/sim/director/nudge.ts#runDirector",
            "src/sim/director/nudge.ts#nudge",
            "src/sim/mystery/scene.ts#playScene",
          ],
          show: lines(
            told(
              nudged,
              added(waiting, nudged).filter((e) => e.type === "scene"),
            ),
            progress(nudged),
          ),
        },
        {
          title: "The accusation, judged by code",
          world: accused.world,
          text: "Mara, with all four facts: solved. The run is over.",
          code: [
            "src/sim/player/commands.ts#applyPlayerCommand",
            "src/sim/mystery/accusation.ts#judgeAccusation",
          ],
          show: lines(told(accused.world, accused.events), `outcome: ${accused.world.outcome}`),
        },
        {
          title: "The ending",
          text: "`endingSummary` tells the truth and what the player found, from the world itself.",
          code: ["src/sim/mystery/ending.ts#endingSummary"],
          show: endingSummary(accused.world, namesOf(accused.world)),
        },
      ];
    },
    questions: [
      {
        q: "How does the director help a stuck player?",
        options: [
          "It makes a villager confess",
          "Through the world: a hidden thing comes to light, or a villager gets a reason to come by",
          "It tells the player the answer",
        ],
        answer: 1,
        why: "It never puts words in anyone's mouth.",
      },
      {
        q: "Who decides whether the accusation is right?",
        options: ["The model", "Code, against the seed's solution", "The villagers vote"],
        answer: 1,
        why: "Invariant 6: the truth lives in the seed; the accusation is judged by code.",
      },
    ],
  },

  "11-mystery/01-the-seed.md": {
    intro:
      "The seed as data: checked by a schema, checked for solvability, applied, and Mara's guardrails.",
    run() {
      const parsed = MysterySeedSchema.safeParse(STOLEN_RELIC);
      const unsolvable = {
        ...STOLEN_RELIC,
        initialKnowledge: STOLEN_RELIC.initialKnowledge.filter(
          (k) => k.factId !== LANTERN_AT_MIDNIGHT,
        ),
      };
      const world = relicVillage();
      const secretLine = world.facts[RELIC_UNDER_WELL]!.statement;
      const day3 = { ...threeClues(), time: { day: 3, minute: 600 } };
      return [
        {
          title: "A possible earned confession",
          text: "A day1 secret assertion is deflected. On day3, two already-held nonsecret clues and a direct relevant question can permit it. This calls the guard directly, not a model.",
          code: [
            "src/minds/secret-speech.ts#guardSecretSpeech",
            "src/minds/secret-speech.ts#confessionEarned",
          ],
          show: show({
            day1: guardSecretSpeech(world, MARA, secretLine, cast),
            earned: guardSecretSpeech(day3, MARA, secretLine, cast, "Where is the relic?"),
          }),
        },
        {
          title: "The seed is checked",
          text: "Its schema checks every reference inside it: facts named by secrets, knowledge, the solution and the timeline must exist.",
          code: ["src/sim/mystery/apply.ts#seedProblems"],
          show: lines(
            `stolen relic: ${parsed.success ? "valid" : "invalid"}`,
            `${STOLEN_RELIC.facts.length} facts, ${STOLEN_RELIC.secrets.length} secrets, ${STOLEN_RELIC.timeline.length} timeline events, ${STOLEN_RELIC.nudges?.length ?? 0} nudges`,
          ),
        },
        {
          title: "Could it ever be solved?",
          text: "Each needed fact must be held by a villager or shown by an event. Remove Tom's lantern and nobody could ever tell the player:",
          code: ["src/sim/mystery/solvable.ts#checkSolvable"],
          show: lines(
            `as written: ${checkSolvable(STOLEN_RELIC).length} problems`,
            `without Tom's lantern: ${checkSolvable(unsolvable).join("; ")}`,
          ),
        },
        {
          title: "Applied to a new world",
          text: "Facts registered, secrets set, knowledge learned (source: seed), the relic moved under the well and hidden, goals pinned.",
          code: ["src/sim/mystery/apply.ts#applyMysterySeed"],
          show: show({
            relic: world.placements["obj:relic" as never],
            hidden: world.objects["obj:relic" as never]?.properties.hidden,
            maraPinned: world.npcs[MARA]?.pinnedGoals,
          }),
        },
        {
          title: "Mara's guardrails",
          text: "Her secrets are `will_lie`, her goal is pinned, and a line in her persona says the guilt weighs on her.",
          code: [
            "src/sim/mystery/persona.ts#personaNoteOf",
            "src/minds/prompts/blocks/persona.ts#personaBlock",
          ],
          show: lines(show(world.secrets[MARA]), personaNoteOf(world, MARA)),
        },
      ];
    },
    questions: [
      {
        q: "A seed's needed fact is known by nobody and shown by no event. What happens?",
        options: [
          "The game starts anyway",
          "`applyMysterySeed` refuses it: the mystery could never be solved",
          "The director invents a way",
        ],
        answer: 1,
        why: "`checkSolvable` runs before the world is changed.",
      },
      {
        q: "How is Mara kept from confessing straight away?",
        options: [
          "Scripted lines",
          "Secret data plus a code speech guard and earned-question policy",
          "The model is told the answer",
        ],
        answer: 1,
        why: "The guard uses held secret facts and deflects early lexical assertions. It does not force a later model confession.",
      },
    ],
  },

  "11-mystery/02-timeline-and-director.md": {
    intro:
      "Things that happen on their day whatever anyone does, and the director watching for a stuck player.",
    run() {
      const start = relicVillage();
      const atTavern = placeActor(
        placeActor(start, TOM, locationId("loc:tavern")),
        MARA,
        locationId("loc:tavern"),
      );
      const day3 = skipTo(atTavern, 3, 10 * 60 + 10);
      const scenes = added(atTavern, day3).filter((e) => e.type === "scene");
      const day2 = skipTo(threeClues(), 2, 9 * 60);
      const day3b = skipTo(threeClues(), 3, 9 * 60);
      return [
        {
          title: "The timeline: day 3, 10:00",
          world: day3,
          text: "The bishop's agent arrives at the tavern and asks about the relic. A `scene` event: nobody in the village did it.",
          code: [
            "src/sim/mystery/timeline.ts#runTimeline",
            "src/sim/mystery/timeline.ts#dueTimelineEvents",
            "src/sim/mystery/scene.ts#playScene",
          ],
          show: told(day3, scenes),
        },
        {
          title: "Only those there see it",
          text: "Tom and Mara were at the tavern, so they learn why the agent came; Elda, at home, doesn't.",
          show: lines(
            `Tom knows: ${day3.knowledge[TOM]?.["fact:agent-came-to-value" as never] ? "yes" : "no"}`,
            `Elda knows: ${day3.knowledge[npcId("npc:elda")]?.["fact:agent-came-to-value" as never] ? "yes" : "no"}`,
          ),
        },
        {
          title: "Progress, day by day",
          text: "The tick records how many needed facts the player holds at the end of each day.",
          code: [
            "src/sim/mystery/progress.ts#recordProgress",
            "src/sim/mystery/progress.ts#progressOn",
          ],
          show: show(day3b.mystery?.progress),
        },
        {
          title: "Stuck?",
          text: "After day 2, if nothing has changed for two days, the player is stuck. On day 2 it's too early; by day 3 they are.",
          code: ["src/sim/director/stall.ts#isStalled"],
          show: lines(`day 2: ${isStalled(day2)}`, `day 3: ${isStalled(day3b)}`),
        },
        {
          title: "One nudge a day",
          text: "The director picks a needed fact the player lacks and does that fact's nudge: a reveal, an approach (a villager gets a goal to come and find the player) or a scene.",
          code: [
            "src/sim/director/nudge.ts#possibleNudges",
            "src/sim/director/nudge.ts#nudge",
            "src/sim/director/nudge.ts#approachGoal",
          ],
          show: show(day3b.mystery?.nudgeLog),
        },
      ];
    },
    questions: [
      {
        q: "On day 3 the bishop's agent speaks at the tavern. Who learns why he came?",
        options: ["Everyone in the village", "Whoever is at the tavern", "Only the player"],
        answer: 1,
        why: "A scene teaches its facts to everyone there, villagers and the player alike.",
      },
      {
        q: "How often may the director nudge?",
        options: [
          "Whenever the player asks",
          "At most once a day, and only when the player is stuck",
          "Every hour",
        ],
        answer: 1,
        why: "One nudge a day, from 07:00, after the first two days.",
      },
    ],
  },

  "11-mystery/03-accusation-and-ending.md": {
    intro: "Three ways an accusation goes, and how the run ends.",
    run() {
      const some = threeClues();
      const all = learn(some, PLAYER, RELIC_UNDER_WELL, "witnessed");
      const wrong = applyPlayerCommand(some, { type: "accuse", npc: TOM, factIds: [] });
      const right = applyPlayerCommand(all, { type: "accuse", npc: MARA, factIds: [] });
      const quit = abandonMystery(some);
      return [
        {
          title: "Right person, a fact missing: suspected",
          text: "The game goes on; the village hears about it.",
          code: [
            "src/sim/mystery/accusation.ts#judgeAccusation",
            "src/sim/mystery/accusation.ts#missingEvidence",
          ],
          show: lines(
            `Mara, now: ${judgeAccusation(some, MARA)}`,
            `missing: ${missingEvidence(some).join(", ")}`,
          ),
        },
        {
          title: "The wrong person: the run ends",
          world: wrong.world,
          text: "Tom didn't do it. His trust in the player drops by 4, and the outcome is `wrong`.",
          code: [
            "src/sim/player/commands.ts#applyPlayerCommand",
            "src/sim/relationships.ts#applyRelationshipRule",
          ],
          show: lines(
            told(wrong.world, wrong.events),
            `outcome: ${wrong.world.outcome}`,
            `Tom's trust in you: ${wrong.world.relationships[TOM]?.player?.trust}`,
          ),
        },
        {
          title: "Right person, all four facts: solved",
          world: right.world,
          text: "The outcome is set, and nobody is asked to think any more.",
          code: ["src/sim/scheduler.ts#dueThinkers"],
          show: lines(
            `outcome: ${right.world.outcome}`,
            `due to think now: ${dueThinkers(right.world).length}`,
          ),
        },
        {
          title: "Remembered by everyone there",
          text: "An accusation is one of the most important things a villager can see (importance 9).",
          code: ["src/sim/memory/importance.ts#heuristicImportance"],
        },
        {
          title: "Or the player gives up",
          text: "`abandonMystery` ends the run as abandoned; the ending summary still tells the truth.",
          code: [
            "src/sim/mystery/ending.ts#abandonMystery",
            "src/sim/mystery/ending.ts#endingSummary",
          ],
          show: endingSummary(quit, namesOf(quit)),
        },
      ];
    },
    questions: [
      {
        q: "You accuse Mara but don't yet know where the relic is. What happens?",
        options: ["Solved", "Suspected: the game goes on", "Wrong: the run ends"],
        answer: 1,
        why: "The right person without all the needed facts is only suspected.",
      },
      {
        q: "What does a wrong accusation cost?",
        options: ["Nothing", "The run ends, and the accused trusts you 4 less", "You lose a clue"],
        answer: 1,
        why: "The `falsely_accused` rule, and the outcome `wrong`.",
      },
    ],
  },
};
