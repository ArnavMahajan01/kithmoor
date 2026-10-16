// Walkthroughs for the 05-npc-decisions guides: the decision format, building the prompt, names to actions,
// deciding and applying, and the mind loop. A scripted model answers; the prompt, the checks and the world are real.

import { mockRaw } from "@brain/adapters/mock";
import { castList } from "@minds/cast";
import { analyzeDecision, applyDecision } from "@minds/decide/apply";
import { decide, DECISION_PURPOSE } from "@minds/decide/decide";
import { applyFallback } from "@minds/decide/fallback";
import { buildNameBook, mapPlan } from "@minds/decide/map-plan";
import { DecisionSchema, type Decision } from "@minds/decide/schema";
import { runMindStep } from "@minds/mind-loop";
import { PROMPT_VERSION } from "@minds/prompts/decision";
import { resolveLocation } from "@minds/resolve-names";
import { toJsonSchema } from "@brain/schema";
import { npcId } from "@shared/ids";
import { formatTime } from "@sim/clock";
import { tick } from "@sim/scheduler";
import { added, cast, lines, recordingBrain, show, told, village, whoIn } from "./kit";
import type { Walkthroughs } from "./types";

const TOM = npcId("npc:tom");
const MARA = npcId("npc:mara");

/** What Tom decides in these examples: go to the well (spelt wrong) and fetch the bucket. */
const TOMS_DECISION: Decision = {
  thought: "The bucket's at the well; I'll fill it before the fish need cleaning.",
  intent: "fetch water from the well",
  say: "Right, water first.",
  plan: [
    { type: "move_to", place: "the welll" },
    { type: "pick_up", object: "bucket" },
    { type: "use", object: "the bucket" },
  ],
};

const headings = (text: string) =>
  text
    .split("\n")
    .filter((l) => l.startsWith("## "))
    .map((l) => l.slice(3))
    .join(" · ");

export const DECISIONS: Walkthroughs = {
  "05-npc-decisions/00-overview.md": {
    intro:
      "Tom decides what to do next: a prompt from what he sees and remembers, a JSON reply, names matched, the plan checked and started.",
    async run() {
      const world = village();
      const { brain, asked } = recordingBrain(() => TOMS_DECISION);
      const answer = await decide(world, TOM, brain, { cast });
      if (!answer.ok) throw new Error(answer.error.message);
      const { mapped, checked } = analyzeDecision(world, TOM, answer.value, cast);
      const after = applyDecision(world, TOM, answer.value, cast);
      const started = tick(tick(after, 1), 1);
      return [
        {
          title: "Build the prompt",
          text: `\`decide\` builds Tom's prompt (\`${PROMPT_VERSION}\`): who he is, the world's rules, what he sees, his goals, memories and what he knows.`,
          code: [
            "src/minds/decide/decide.ts#decide",
            "src/minds/prompts/decision.ts#buildDecisionPrompt",
          ],
          show: `sections: ${headings(asked[0]?.user ?? "")}`,
        },
        {
          title: "The model replies in JSON",
          text: "A thought, an intent, maybe something to say, and a plan of up to five steps, in words (no ids).",
          show: asked[0]?.result ?? "",
        },
        {
          title: "Words become actions",
          text: '`mapPlan` matches names to ids, forgiving small typos ("the welll" is the well).',
          code: ["src/minds/decide/map-plan.ts#mapPlan", "src/minds/resolve-names.ts#resolveName"],
          show: show(mapped.actions),
        },
        {
          title: "Checked before anything happens",
          text: "`precheckPlan` tries the plan on a copy of the world, step by step, so an impossible step is caught now.",
          code: ["src/minds/decide/precheck.ts#precheckPlan"],
          show: show({ valid: checked.valid.length, failure: checked.failure }),
        },
        {
          title: "Applied: a thought and a plan",
          world: after,
          text: "`applyDecision` records the thought (with how each step fared) and sets the plan. The spoken line goes first in the plan.",
          code: [
            "src/minds/decide/apply.ts#applyDecision",
            "src/sim/actions/plan-state.ts#setPlan",
          ],
          show: lines(
            told(after, added(world, after)),
            `plan: ${show(after.npcs[TOM]?.plan.map((a) => a.type))}`,
          ),
        },
        {
          title: "The next tick starts it",
          world: started,
          text: "Plans run through `performAction` as the clock moves: one minute to say his line, then he sets off for the well.",
          code: [
            "src/sim/actions/plan.ts#advancePlans",
            "src/sim/actions/executor.ts#performAction",
          ],
          show: told(started, added(after, started)),
        },
      ];
    },
    questions: [
      {
        q: 'The model writes "the welll". What happens?',
        options: [
          "The step is refused",
          "It is matched to the well, forgiving the small typo",
          "The referee is asked",
        ],
        answer: 1,
        why: "Name matching allows a small edit distance, scaled to the name's length.",
      },
      {
        q: "Does the model's plan ever use ids like `loc:well`?",
        options: ["Yes, always", "No: it uses names; code turns them into ids", "Only for objects"],
        answer: 1,
        why: "The model only sees and writes names; ids stay inside the code.",
      },
    ],
  },

  "05-npc-decisions/01-the-decision.md": {
    intro: "The exact JSON a villager returns, and what the schema refuses.",
    run() {
      const good = DecisionSchema.safeParse(TOMS_DECISION);
      const bad = DecisionSchema.safeParse({
        thought: "",
        intent: "fly",
        say: null,
        plan: [{ type: "fly", to: "the moon" }],
      });
      return [
        {
          title: "Four fields",
          text: "`thought` (private), `intent` (what they're trying to do), `say` (aloud, or null) and `plan` (the steps).",
          show: show(TOMS_DECISION),
        },
        {
          title: "Seven kinds of step",
          text: "Each step mirrors one of the seven actions, in words: walk to a place, pick up a thing, give it to someone… The schema is sent to the model as JSON Schema.",
          code: ["src/brain/schema.ts#toJsonSchema"],
          show: show(toJsonSchema(DecisionSchema), 800),
        },
        {
          title: "A good decision passes",
          text: "The schema checks every field and every step.",
          show: `ok: ${good.success}`,
        },
        {
          title: "A bad one doesn't",
          text: "An empty thought and an unknown step type are refused, with the reasons. The brain shows these to the model on its retry.",
          code: [
            "src/brain/parse.ts#parseModelOutput",
            "src/brain/adapter-base.ts#retryInstruction",
          ],
          show: show(bad.error?.issues.map((i) => `${i.path.join(".")}: ${i.message}`)),
        },
      ];
    },
    questions: [
      {
        q: "Who reads a villager's `thought`?",
        options: [
          "Everyone nearby",
          "Nobody in the village: it's private (the player may see it in the mind inspector later)",
          "Only the player",
        ],
        answer: 1,
        why: "`say` is spoken; `thought` is private.",
      },
      {
        q: 'A plan step has `"type": "fly"`. What happens?',
        options: [
          "The villager flies",
          "The schema refuses it; the model gets one retry",
          "It is mapped to walking",
        ],
        answer: 1,
        why: "Steps must be one of the seven action types; anything else fails the schema.",
      },
    ],
  },

  "05-npc-decisions/02-building-the-prompt.md": {
    intro: "What Mara's decision prompt actually says, block by block.",
    async run() {
      const world = village();
      const { brain, asked } = recordingBrain(() => TOMS_DECISION);
      await decide(world, MARA, brain, { cast });
      const call = asked[0];
      const user = call?.user ?? "";
      const block = (title: string) => {
        const start = user.indexOf(`## ${title}`);
        if (start === -1) return "";
        const end = user.indexOf("\n## ", start + 3);
        return user.slice(start, end === -1 ? undefined : end);
      };
      return [
        {
          title: "The system message: the rules of the game",
          text: "Who she is in one line, the grounding rule, how the world works (the seven things a body can do, the places she can name), and the exact JSON to reply with.",
          code: [
            "src/minds/prompts/decision.ts#buildDecisionPrompt",
            "src/minds/prompts/blocks/world-rules.ts#worldRulesBlock",
          ],
          show: (call?.system ?? "").slice(0, 900),
        },
        {
          title: "Who you are",
          text: "Her persona: age, role, traits, how she speaks, a short backstory, and how she feels right now (rested, not hungry).",
          code: ["src/minds/prompts/blocks/persona.ts#personaBlock"],
          show: block("Who you are"),
        },
        {
          title: "What you want to do today",
          text: "Her goals, and her habit at this time of day, given as a hint, not an order.",
          code: [
            "src/minds/prompts/blocks/goals.ts#goalsBlock",
            "src/sim/routine.ts#currentRoutine",
          ],
          show: block("What you want to do today"),
        },
        {
          title: "What is around you",
          text: "The perception block: time, place, people, things, what she carries, what she heard. Later phases add memories, feelings about people and known facts as more blocks.",
          code: ["src/minds/prompts/blocks/perception.ts#perceptionBlock"],
          show: block("What is around you"),
        },
        {
          title: "Fitted to a budget",
          text: "If the prompt is too long, the least important blocks are dropped first (old memories before who she is).",
          code: ["src/brain/tokens.ts#fitToBudget"],
          show: `blocks in this prompt: ${headings(user)}`,
        },
      ];
    },
    questions: [
      {
        q: "Why does the prompt list the places she can name?",
        options: [
          "So her plan uses names the code can match to real places",
          "To teach her geography",
          "For the player",
        ],
        answer: 0,
        why: "A plan that names a real place can be mapped to an id and walked.",
      },
      {
        q: "The prompt is over budget. What is dropped first?",
        options: [
          "Her persona",
          "The lowest-priority blocks, such as older memories",
          "Her perception",
        ],
        answer: 1,
        why: "`fitToBudget` keeps the most important blocks.",
      },
    ],
  },

  "05-npc-decisions/03-names-to-actions.md": {
    intro:
      "Turning the words in a plan into ids, forgiving typos, and stopping at the first name nothing matches.",
    run() {
      const world = village();
      const book = buildNameBook(world, cast);
      const places = book.locations;
      const plan = mapPlan(
        [
          { type: "move_to", place: "the welll" },
          { type: "pick_up", object: "bucket" },
          { type: "give", object: "bucket", to: "the newcomer" },
          { type: "move_to", place: "the castle" },
          { type: "wait", minutes: 10 },
        ],
        world,
        TOM,
        cast,
      );
      return [
        {
          title: "A name book",
          text: '`buildNameBook` lists every place, object and person with their names and aliases ("the pub" for the tavern).',
          code: ["src/minds/decide/map-plan.ts#buildNameBook"],
          show: places
            .slice(0, 6)
            .map(
              (p) =>
                `${p.id}: ${p.name}${p.aliases?.length ? ` (also ${p.aliases.join(", ")})` : ""}`,
            )
            .join("\n"),
        },
        {
          title: "Forgiving matching",
          text: "Case, \"the\" and small typos don't matter; how many letters may be wrong depends on the name's length.",
          code: [
            "src/minds/resolve-names.ts#resolveLocation",
            "src/minds/resolve-names.ts#normalizeName",
            "src/minds/resolve-names.ts#editDistance",
          ],
          show: ["The Well", "the welll", "WELL", "the wall street"]
            .map((n) => `"${n}" → ${resolveLocation(n, places) ?? "no match"}`)
            .join("\n"),
        },
        {
          title: "Map the plan, step by step",
          text: '`mapPlan` turns each step into an action. "the newcomer" is the player.',
          code: ["src/minds/decide/map-plan.ts#mapPlan"],
          show: show(plan.actions),
        },
        {
          title: "Stop at the first name nothing matches",
          text: '"the castle" isn\'t a place, so mapping stops there; that step and the rest are left over, with the reason.',
          show: show({ problem: plan.problem, unmapped: plan.unmapped }),
        },
      ];
    },
    questions: [
      {
        q: 'The plan says "walk to the castle" and there is no castle. What happens to the steps after it?',
        options: [
          "They run anyway",
          "They are left unmapped with the first; the plan stops there",
          "The castle is created",
        ],
        answer: 1,
        why: "Mapping stops at the first step it can't understand.",
      },
      {
        q: "Why allow typos at all?",
        options: [
          "Small models misspell names; a one-letter slip shouldn't waste a decision",
          "To save tokens",
          "Players type badly",
        ],
        answer: 0,
        why: "Forgiving matching keeps a small model's good plans usable.",
      },
    ],
  },

  "05-npc-decisions/04-deciding-and-applying.md": {
    intro:
      "From a reply to the world: a plan whose second step is impossible, and a model that gives nothing usable.",
    async run() {
      const world = village();
      const impossible: Decision = {
        ...TOMS_DECISION,
        plan: [
          { type: "pick_up", object: "the relic" },
          { type: "move_to", place: "the well" },
        ],
      };
      const { checked } = analyzeDecision(world, TOM, impossible, cast);
      const applied = tick(applyDecision(world, TOM, TOMS_DECISION, cast), 1);
      const { brain } = recordingBrain(() => mockRaw("Hmm, let me think about my day."));
      const broken = await decide(world, TOM, brain, { cast });
      const fallback = applyFallback(world, TOM, cast);
      return [
        {
          title: "Precheck finds the impossible step",
          text: "Tom can't pick up the relic from his cottage, so the precheck stops there and says why.",
          code: [
            "src/minds/decide/apply.ts#analyzeDecision",
            "src/minds/decide/precheck.ts#precheckPlan",
          ],
          show: show(checked.failure),
        },
        {
          title: "A good plan is applied",
          world: applied,
          text: "The thought is recorded and the plan set (his line first). One tick later the line is said and the first step started; the rest wait their turn.",
          code: ["src/minds/decide/apply.ts#applyDecision", "src/sim/actions/plan.ts#advancePlans"],
          show: lines(
            told(applied, added(world, applied)),
            `steps still waiting: ${applied.npcs[TOM]?.plan.length}`,
          ),
        },
        {
          title: "The model gives nothing usable",
          text: "Plain words twice: the brain returns an error instead of a decision.",
          code: ["src/minds/decide/decide.ts#decide"],
          show: broken.ok ? "ok" : `${broken.error.kind}: ${broken.error.message}`,
        },
        {
          title: "The fallback keeps the world going",
          world: fallback,
          text: "`applyFallback` has him carry on with his routine for a while, so a failed call never freezes anyone.",
          code: ["src/minds/decide/fallback.ts#applyFallback"],
          show: lines(
            told(fallback, added(world, fallback)),
            `plan: ${show(fallback.npcs[TOM]?.plan)}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "The model fails to answer twice. What does the villager do?",
        options: [
          "Stands frozen until the model works",
          "Carries on with a fallback activity for a while",
          "The game crashes",
        ],
        answer: 1,
        why: "Invalid output means fallback, never a crash (invariant 3), and the game never waits on a model (invariant 4).",
      },
      {
        q: "When is a plan's impossible step found?",
        options: [
          "Only when the villager reaches it",
          "Before anything happens, by trying the plan on a copy of the world",
          "Never",
        ],
        answer: 1,
        why: "`precheckPlan` runs every step on a copy first.",
      },
    ],
  },

  "05-npc-decisions/05-the-mind-loop.md": {
    intro:
      "One round of the mind loop: everyone due thinks, the calls go out together, and the answers are applied in id order.",
    async run() {
      const world = village();
      const { brain, asked } = recordingBrain((call) => {
        const who = whoIn(call.messages.map((m) => m.content).join("\n"));
        if (call.purpose !== DECISION_PURPOSE) return undefined;
        return who === "Elda"
          ? mockRaw("I'm not sure.")
          : {
              thought: `${who} stretches.`,
              intent: "start the day",
              say: null,
              plan: [{ type: "wait", minutes: 20, activity: "getting ready" }],
            };
      });
      let seen = "";
      const after = await runMindStep(world, brain, {
        cast,
        onThinking: (w) =>
          (seen = Object.values(w.npcs)
            .filter((n) => n.thinking)
            .map((n) => n.id)
            .join(", ")),
      });
      return [
        {
          title: "Who is due",
          text: "`runMindStep` asks `dueThinkers`; at 06:00 that is everyone.",
          code: ["src/minds/mind-loop.ts#runMindStep", "src/sim/scheduler.ts#dueThinkers"],
          show: castList(cast)
            .map((p) => p.name)
            .join(", "),
        },
        {
          title: "Marked as thinking",
          text: "Each is marked `thinking` (a `think_started` event), so nobody is asked twice while a call is out.",
          code: ["src/sim/thinking.ts#startThinking"],
          show: `thinking: ${seen}`,
        },
        {
          title: "The calls go out together",
          text: "All decisions are requested at once; the brain's queue decides the order they're served.",
          code: ["src/minds/decide/decide.ts#decide"],
          show: asked
            .map((a) => `${whoIn(a.system)}: ${a.ok ? "answered" : "no usable answer"}`)
            .join("\n"),
        },
        {
          title: "Applied in id order",
          world: after,
          text: "Answers are applied one by one in villager id order, so the same replies always give the same world. Elda's failed call uses the fallback.",
          code: [
            "src/minds/decide/apply.ts#applyDecision",
            "src/minds/decide/fallback.ts#applyFallback",
          ],
          show: told(
            after,
            added(world, after).filter((e) => e.type !== "think_started"),
          ),
        },
        {
          title: "Remembered",
          text: "What happened in the round becomes memories for whoever saw it.",
          code: ["src/sim/memory/observe.ts#recordObservations"],
          show: `${formatTime(after.time)} · memories: ${Object.values(after.memories).reduce((n, m) => n + (m?.length ?? 0), 0)}`,
        },
      ];
    },
    questions: [
      {
        q: "Why are answers applied in villager id order, not in the order they come back?",
        options: [
          "It looks nicer",
          "So the same replies always give the same world, however the calls finish",
          "Ids are alphabetical",
        ],
        answer: 1,
        why: "Determinism: timing must not change the result.",
      },
      {
        q: "Why mark a villager as `thinking`?",
        options: [
          "So they aren't asked again while their call is out",
          "To show a thought bubble only",
          "To pause the clock",
        ],
        answer: 0,
        why: "`dueThinkers` skips anyone already waiting on the model.",
      },
    ],
  },
};
