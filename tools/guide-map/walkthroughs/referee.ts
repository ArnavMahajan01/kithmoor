// Walkthroughs for the 06-referee guides: when the referee is asked and how often, asking it, applying its verdict,
// and the referee eval. Tom wants to search the river bed with a rope: something the rules don't cover.

import { analyzeDecision, applyDecision } from "@minds/decide/apply";
import type { Decision } from "@minds/decide/schema";
import { runMindStep } from "@minds/mind-loop";
import { CANT_MANAGE_MESSAGE } from "@minds/referee/apply";
import { refereeCallsLeft, resolveRefereeConfig } from "@minds/referee/budget";
import { referee, REFEREE_PURPOSE } from "@minds/referee/referee";
import { refereeRequestFor } from "@minds/referee/request";
import { RefereeVerdictSchema, type RefereeVerdict } from "@minds/referee/schema";
import { REFEREE_PROMPT_VERSION } from "@minds/prompts/referee";
import { DECISION_PURPOSE } from "@minds/decide/decide";
import { locationId, npcId, objectId } from "@shared/ids";
import { holding, placeActor } from "@sim/actions/test-support";
import { recordRefereeCall, refereeCallsFor } from "@sim/referee-calls";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { added, cast, lines, recordingBrain, show, told, village, whoIn } from "./kit";
import type { Walkthroughs } from "./types";
import casesText from "../../fixtures/referee-cases.json?raw";
import { parseCases } from "../../referee-eval/cases";
import { runCase } from "../../referee-eval/run";

const TOM = npcId("npc:tom");
const RIVER = locationId("loc:river");
const ROPE = objectId("obj:rope");

const SEARCH: Decision = {
  thought: "If the ring went in the water, it'll be on the river bed.",
  intent: "search the river bed",
  say: null,
  plan: [{ type: "use", object: "rope", on: "the river bed" }],
};

const YES: RefereeVerdict = {
  possible: true,
  reason: "Wading in the shallows with a rope is easy enough.",
  steps: [{ type: "wait", minutes: 15, activity: "feeling along the river bed" }],
  propertyChanges: [{ object: "rope", property: "wet", value: true }],
  narration: "Tom wades into the shallows and drags the rope along the river bed.",
};

/** Tom at the river with the rope. */
const tomAtRiver = (): WorldState => holding(placeActor(village(), TOM, RIVER), TOM, ROPE);

export const REFEREE: Walkthroughs = {
  "06-referee/00-overview.md": {
    intro:
      "Tom wants to search the river bed with his rope. No rule covers it, so a second model call, the referee, judges it.",
    async run() {
      const world = tomAtRiver();
      const resting: Decision = {
        thought: "A quiet start.",
        intent: "rest",
        say: null,
        plan: [{ type: "wait", minutes: 30, activity: "resting" }],
      };
      const { brain, asked } = recordingBrain((call) => {
        if (call.purpose === REFEREE_PURPOSE) return YES;
        if (call.purpose !== DECISION_PURPOSE) return undefined;
        return whoIn(call.messages.map((m) => m.content).join("\n")) === "Tom" ? SEARCH : resting;
      });
      const after = await runMindStep(world, brain, { cast });
      const done = tick(after, 20);
      const toms = (from: WorldState, to: WorldState) =>
        added(from, to).filter(
          (e) => e.actorId === TOM && e.type !== "think_started" && e.type !== "think_finished",
        );
      return [
        {
          title: "Tom's decision names something unknown",
          text: "\"the river bed\" isn't a thing the world knows, so the step can't be mapped.",
          code: ["src/minds/decide/map-plan.ts#mapPlan"],
          show: show(SEARCH.plan),
        },
        {
          title: "The rules can't settle it, so ask",
          text: '`refereeTrigger` spots a step the rules couldn\'t settle (a name nothing matches, or "Nothing happens") and the referee is asked, within the daily budget.',
          code: [
            "src/minds/referee/trigger.ts#refereeTrigger",
            "src/minds/referee/budget.ts#refereeCallsLeft",
          ],
          show: asked
            .map((a) =>
              a.purpose === REFEREE_PURPOSE
                ? "the referee: judging Tom's step"
                : `${whoIn(a.system)}: ${a.purpose}`,
            )
            .join("\n"),
        },
        {
          title: "The referee judges the body and the world",
          text: `A separate prompt (\`${REFEREE_PROMPT_VERSION}\`) asks: could a person physically do this here and now, and what would happen?`,
          code: [
            "src/minds/referee/referee.ts#referee",
            "src/minds/prompts/referee.ts#buildRefereePrompt",
          ],
          show: asked.find((a) => a.purpose === REFEREE_PURPOSE)?.result ?? "",
        },
        {
          title: "The verdict becomes ordinary steps and allowed changes",
          world: after,
          text: "Its steps are checked like any plan; its property changes must use the closed vocabulary and things within reach.",
          code: [
            "src/minds/referee/apply.ts#applyVerdict",
            "src/minds/referee/apply.ts#verdictActions",
          ],
          show: told(after, toms(world, after)),
        },
        {
          title: "And it happens",
          world: done,
          text: "The wait runs on the clock like anything else.",
          show: lines(
            told(done, toms(after, done)),
            `rope wet: ${String(done.objects[ROPE]?.properties.wet)}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "When is the referee asked?",
        options: [
          "For every decision",
          "Only for a step the rules couldn't settle, within a daily budget",
          "When the player asks",
        ],
        answer: 1,
        why: "Code handles everything it can; the referee is the exception, and it costs a model call.",
      },
      {
        q: "The referee says the rope gets wet. How is that change made?",
        options: [
          "The referee edits the world",
          "Code applies it, only if `wet` is in the vocabulary and the rope is within reach",
          "It is ignored",
        ],
        answer: 1,
        why: "Model output never changes the world directly (invariant 2); property changes use the closed vocabulary (invariant 9).",
      },
    ],
  },

  "06-referee/01-when-to-ask.md": {
    intro: "Which steps go to the referee, and how a daily budget stops a villager asking all day.",
    run() {
      const world = tomAtRiver();
      const odd = analyzeDecision(world, TOM, SEARCH, cast);
      const plain = analyzeDecision(
        world,
        TOM,
        { ...SEARCH, plan: [{ type: "move_to", place: "the well" }] },
        cast,
      );
      const config = resolveRefereeConfig();
      let used = world;
      for (let i = 0; i < config.maxRefereeCallsPerNpcPerDay; i++)
        used = recordRefereeCall(used, TOM);
      return [
        {
          title: "An ordinary plan: no referee",
          text: "Walking to the well maps and prechecks fine, so there is nothing to judge.",
          code: [
            "src/minds/decide/apply.ts#analyzeDecision",
            "src/minds/referee/trigger.ts#refereeTrigger",
          ],
          show: `trigger: ${show(plain.trigger)}`,
        },
        {
          title: "An odd step: a trigger",
          text: 'Using the rope on "the river bed" names nothing the world has, so the trigger says which step and why.',
          code: ["src/minds/referee/trigger.ts#refereeTrigger"],
          show: show(odd.trigger),
        },
        {
          title: "Calls are counted per villager per day",
          text: "Each call is recorded in the world, so the count survives saves and replays.",
          code: [
            "src/sim/referee-calls.ts#recordRefereeCall",
            "src/sim/referee-calls.ts#refereeCallsFor",
          ],
          show: `Tom's calls today: ${refereeCallsFor(used, used.time.day, TOM)}`,
        },
        {
          title: "Over budget: refused without asking",
          text: `With no calls left, the step is refused with "${CANT_MANAGE_MESSAGE}" and no model is called.`,
          code: ["src/minds/referee/budget.ts#refereeCallsLeft"],
          show: `limit ${config.maxRefereeCallsPerNpcPerDay} a day · calls left: ${refereeCallsLeft(used, TOM, config)}`,
        },
      ];
    },
    questions: [
      {
        q: "Why count referee calls in the world rather than in memory?",
        options: [
          "So the count survives saving, loading and replays",
          "It is faster",
          "The model needs to see it",
        ],
        answer: 0,
        why: "The world is the single source of truth, and it is what gets saved and replayed.",
      },
      {
        q: "Tom has used all his referee calls today and proposes something odd. What happens?",
        options: [
          "The referee is asked anyway",
          'The step is refused with "You can\'t quite manage that."',
          "He waits until midnight",
        ],
        answer: 1,
        why: "Over budget means not asked at all, and refused like any step the villager can't manage.",
      },
    ],
  },

  "06-referee/02-asking-the-referee.md": {
    intro: "What the referee is asked, and the exact verdict it must reply with.",
    async run() {
      const world = tomAtRiver();
      const { trigger } = analyzeDecision(world, TOM, SEARCH, cast);
      if (!trigger) throw new Error("no trigger");
      const request = refereeRequestFor(SEARCH, trigger);
      const { brain, asked } = recordingBrain(() => YES);
      const verdict = await referee(world, TOM, request, brain, { cast });
      const bad = RefereeVerdictSchema.safeParse({
        ...YES,
        propertyChanges: [{ object: "rope", property: "glowing", value: true }],
      });
      return [
        {
          title: "The request",
          text: "What Tom intends, and the step to judge, in his own words.",
          code: ["src/minds/referee/request.ts#refereeRequestFor"],
          show: show(request),
        },
        {
          title: "The prompt",
          text: "Strict about physics, fair about ordinary effort: no flying or magic, but people can wade, dig, climb and carry. It lists what is here and what may change.",
          code: [
            "src/minds/prompts/referee.ts#buildRefereePrompt",
            "src/minds/prompts/referee.ts#vocabularyLines",
          ],
          show: lines(
            (asked[0]?.system ?? "").slice(0, 380),
            "…",
            (asked[0]?.user ?? "").slice(0, 500),
          ),
        },
        {
          title: "The verdict",
          text: "possible, a reason, up to three ordinary steps, up to three property changes, and one line of narration.",
          code: ["src/minds/referee/referee.ts#referee"],
          show: verdict.ok ? show(verdict.value) : verdict.error.message,
        },
        {
          title: "Only the closed vocabulary",
          text: "A change to a property that doesn't exist (`glowing`) fails the schema, so it can't reach the world.",
          show: show(bad.error?.issues.map((i) => `${i.path.join(".")}: ${i.message}`)),
        },
      ];
    },
    questions: [
      {
        q: "What does the referee judge?",
        options: [
          "Whether the plan is wise",
          "Whether a person could physically do it here and now, and what would happen",
          "Whether the player would like it",
        ],
        answer: 1,
        why: "It judges the body and the world, not the wisdom of the idea.",
      },
      {
        q: "How many steps may a verdict add?",
        options: ["Any number", "Up to three", "One"],
        answer: 1,
        why: "`MAX_VERDICT_STEPS` is 3, and they are ordinary actions, checked like any plan.",
      },
    ],
  },

  "06-referee/03-applying-the-verdict.md": {
    intro:
      "The same odd idea judged two ways: yes, with steps and a change; and no, with a reason Tom remembers.",
    run() {
      const world = tomAtRiver();
      const { trigger } = analyzeDecision(world, TOM, SEARCH, cast);
      if (!trigger) throw new Error("no trigger");
      const yes = applyDecision(world, TOM, SEARCH, cast, { referee: { verdict: YES } });
      const no = applyDecision(world, TOM, SEARCH, cast, {
        referee: {
          verdict: {
            possible: false,
            reason: "The river is too deep and fast here.",
            steps: [],
            propertyChanges: [],
            narration: "Tom eyes the water and thinks better of it.",
          },
        },
      });
      const failed = applyDecision(world, TOM, SEARCH, cast, { referee: { verdict: null } });
      return [
        {
          title: "Yes: steps, a change, a narration",
          world: yes,
          text: "The thought is recorded, the narration and the allowed property change become events, and the verdict's steps join the plan.",
          code: [
            "src/minds/decide/apply.ts#applyDecision",
            "src/minds/referee/apply.ts#applyVerdict",
          ],
          show: lines(told(yes, added(world, yes)), `plan: ${show(yes.npcs[TOM]?.plan)}`),
        },
        {
          title: "No: a refusal with the referee's reason",
          world: no,
          text: 'A "no" becomes an `action_rejected` event with the reason, which Tom remembers as something he tried.',
          code: ["src/minds/referee/apply.ts#applyVerdict"],
          show: told(no, added(world, no)),
        },
        {
          title: "No answer at all",
          text: `If the referee couldn't answer, the step is refused with "${CANT_MANAGE_MESSAGE}", and the world goes on.`,
          show: told(failed, added(world, failed)),
        },
        {
          title: "Remembered",
          text: 'Refusals are marked memorable, so they become memories ("I tried to … but …") and he doesn\'t keep trying the same thing.',
          code: ["src/sim/memory/observe.ts#recordObservations"],
        },
      ];
    },
    questions: [
      {
        q: "The referee says no. What does Tom get?",
        options: [
          "Nothing",
          "A refusal event with the referee's reason, which he remembers",
          "A punishment",
        ],
        answer: 1,
        why: '"No" becomes `action_rejected`, memorable like any refusal.',
      },
      {
        q: "The referee's call fails. What happens to the step?",
        options: [
          "It is retried until it works",
          'It is refused with "You can\'t quite manage that."',
          "It goes ahead anyway",
        ],
        answer: 1,
        why: "No verdict means the step can't be done; the world never waits on the model.",
      },
    ],
  },

  "06-referee/04-trying-it-out.md": {
    intro:
      "The referee eval: 22 cases with expected answers, asked of a model and scored. Here, two cases with a scripted model.",
    async run() {
      const cases = parseCases(JSON.parse(casesText));
      const wade = cases.find((c) => c.id === "wade-river-ring");
      const fly = cases.find((c) => c.id === "fly-over-chapel");
      if (!wade || !fly) throw new Error("cases missing");
      const { brain } = recordingBrain(() => ({
        possible: true,
        reason: "Easy enough.",
        steps: [{ type: "wait", minutes: 10, activity: "trying" }],
        propertyChanges: [],
        narration: "They give it a go.",
      }));
      const first = await runCase(wade, brain);
      const second = await runCase(fly, brain);
      return [
        {
          title: "Cases with expected answers",
          text: "Each case is a villager, a place, what they carry, an odd step, and what a sensible referee would say.",
          code: [
            "tools/referee-eval/cases.ts#parseCases",
            "tools/referee-eval/cases.ts#buildCaseWorld",
          ],
          show: lines(`${cases.length} cases`, show(wade, 500)),
        },
        {
          title: "Asked like the game asks",
          text: "`runCase` builds the case's world and asks the referee exactly as the game would.",
          code: ["tools/referee-eval/run.ts#runCase", "src/minds/referee/referee.ts#referee"],
          show: show(first, 500),
        },
        {
          title: "A model that says yes to everything fails",
          text: 'Our scripted "model" also says flying over the chapel is possible: the eval marks it wrong.',
          show: show(second, 500),
        },
        {
          title: "The real result",
          text: "On `qwen2.5:1.5b` the referee agreed with 16 of 22 cases (73%) and made none of the 4 expected property changes. Run it with `npm run eval:referee`.",
          code: [
            "tools/referee-eval/run.ts#runRefereeEval",
            "tools/referee-eval/run.ts#formatTable",
          ],
        },
      ];
    },
    questions: [
      {
        q: "What does the eval measure?",
        options: [
          "Speed only",
          "How often the model's verdicts agree with sensible expected answers",
          "How many tokens it uses",
        ],
        answer: 1,
        why: "Each case has an expected verdict (and sometimes property changes) to compare against.",
      },
      {
        q: "What did the first real run find on the 1.5B model?",
        options: [
          "Perfect agreement",
          "16 of 22 agreed, and it made none of the expected property changes",
          "It never answered",
        ],
        answer: 1,
        why: "That result is recorded in the referee eval guide and the tracker's follow-ups.",
      },
    ],
  },
};
