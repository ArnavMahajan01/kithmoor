// Walkthroughs for the 07-memory guides: memories from events, recall (recency, importance, relevance), nightly
// reflection, and relationships with the opinion of the player. Real memory code; a scripted model where one is asked.

import { createMockEmbedder } from "@brain/embeddings/mock";
import { recall } from "@minds/memory/recall";
import { scoreMemories } from "@minds/memory/retrieve";
import { createMemoryVectors } from "@minds/memory/vectors";
import { memoryBlock } from "@minds/prompts/blocks/memories";
import { relationshipBlock } from "@minds/prompts/blocks/relationships";
import { REFLECTION_PURPOSES, runReflections } from "@minds/reflection/reflect";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { performAction } from "@sim/actions/executor";
import { holding, placeActor } from "@sim/actions/test-support";
import { formatTime } from "@sim/clock";
import { heuristicImportance } from "@sim/memory/importance";
import { recordObservations } from "@sim/memory/observe";
import { recencyScore } from "@sim/memory/recency";
import { queueDueReflections, queuedReflections } from "@sim/memory/reflection-jobs";
import { memoriesOf } from "@sim/memory/store";
import { perceive } from "@sim/perception";
import { applyRelationshipRule, relationshipOf } from "@sim/relationships";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { cast, lines, namesOf, recordingBrain, relicVillage, show, village, whoIn } from "./kit";
import type { Walkthroughs } from "./types";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const SQUARE = locationId("loc:square");
const BREAD = objectId("obj:bread");

/** A morning in the square: Tom says hello twice, Elda gives Mara bread, an hour passes. */
function busyMorning(start: WorldState = village()): WorldState {
  let world = placeActor(placeActor(placeActor(start, MARA, SQUARE), TOM, SQUARE), ELDA, SQUARE);
  world = holding(world, ELDA, BREAD);
  world = performAction(world, TOM, { type: "say", text: "Morning, all!" }).world;
  world = recordObservations(tick(world, 1), namesOf(world));
  world = performAction(world, TOM, { type: "say", text: "Morning, all!" }).world;
  world = recordObservations(tick(world, 1), namesOf(world));
  world = performAction(world, ELDA, { type: "give", objectId: BREAD, to: MARA }).world;
  return recordObservations(tick(world, 60), namesOf(world));
}

const memoryLines = (world: WorldState, id: typeof MARA) =>
  memoriesOf(world, id)
    .map(
      (m) =>
        `[${formatTime(m.time)}] (${m.importance}) ${m.text}${m.count && m.count > 1 ? ` ×${m.count}` : ""}`,
    )
    .join("\n");

export const MEMORY: Walkthroughs = {
  "07-memory/00-overview.md": {
    intro:
      "A morning in the square becomes Mara's memories; she recalls the ones that matter, reflects at night, and likes Elda a little more.",
    async run() {
      const world = busyMorning();
      const look = perceive(world, MARA);
      const recalled = await recall(world, MARA, look, namesOf(world));
      const late = queueDueReflections(tick(world, 16 * 60));
      return [
        {
          title: "What she saw becomes memories",
          world: world,
          text: "`recordObservations` turns each event into a memory for everyone who saw it, scoring how important it is.",
          code: [
            "src/sim/memory/observe.ts#recordObservations",
            "src/sim/memory/importance.ts#heuristicImportance",
          ],
          show: memoryLines(world, MARA),
        },
        {
          title: "She brings the right ones to mind",
          text: "Before deciding, `recall` picks the memories that score best on recency, importance and relevance.",
          code: ["src/minds/memory/recall.ts#recall", "src/minds/memory/retrieve.ts#scoreMemories"],
          show: memoryBlock(recalled, world.time),
        },
        {
          title: "At night she reflects",
          text: "At bedtime a reflection is queued; the minds turn the day into beliefs and tomorrow's goals.",
          code: [
            "src/sim/memory/reflection-jobs.ts#queueDueReflections",
            "src/minds/reflection/reflect.ts#runReflections",
          ],
          show: show(queuedReflections(late)),
        },
        {
          title: "She feels differently about people",
          text: "Elda gave her bread, so Mara's affection for Elda went up (the `gift` rule).",
          code: [
            "src/sim/relationships.ts#applyRelationshipRule",
            "src/sim/relationships.ts#relationshipOf",
          ],
          show: show(relationshipOf(world, MARA, ELDA)),
        },
      ];
    },
    questions: [
      {
        q: "Who remembers an event?",
        options: [
          "Everyone in the village",
          "Whoever was there to see it",
          "Only the one who did it",
        ],
        answer: 1,
        why: "`witnessesOf` is everyone at the place when it happened.",
      },
      {
        q: "Which memories go into a decision prompt?",
        options: [
          "All of them",
          "The best few by recency, importance and relevance",
          "The newest few",
        ],
        answer: 1,
        why: "Retrieval scores every memory on three things and keeps the top k (8).",
      },
    ],
  },

  "07-memory/01-memories-and-observations.md": {
    intro:
      "How events become memories: one per witness, scored, and repeated small things merged into one.",
    run() {
      const world = busyMorning();
      const given = world.events.find((e) => e.type === "gave");
      const said = world.events.find((e) => e.type === "said");
      const about = (id: typeof MARA) =>
        memoriesOf(world, id).find(
          (m) => given !== undefined && m.sourceEventIds.includes(given.id),
        )?.text;
      return [
        {
          title: "One memory per witness",
          world: world,
          text: "The gift was seen by Mara, Elda and Tom, so each gets a memory, from their own point of view.",
          code: [
            "src/sim/memory/observe.ts#witnessesOf",
            "src/sim/memory/observe.ts#observationFor",
          ],
          show: lines(`Mara: ${about(MARA)}`, `Elda: ${about(ELDA)}`, `Tom:  ${about(TOM)}`),
        },
        {
          title: "How important?",
          text: "A quick rule scores each memory 1–10: being given something matters more to the one receiving it than small talk does.",
          code: ["src/sim/memory/importance.ts#heuristicImportance"],
          show:
            given && said
              ? lines(
                  `the gift, for Mara: ${heuristicImportance(given, MARA, world)}`,
                  `the gift, for Tom:  ${heuristicImportance(given, TOM, world)}`,
                  `small talk, for Mara: ${heuristicImportance(said, MARA, world)}`,
                )
              : "",
        },
        {
          title: "Repeats merge",
          text: "Tom said exactly the same thing twice, a minute apart: the same observation within a few minutes merges into one memory with a count (×2), so repeats don't crowd out what matters.",
          code: ["src/sim/memory/observe.ts#rememberObservation"],
          show: memoryLines(world, MARA),
        },
        {
          title: "A cap, and what is kept",
          text: "Each villager keeps at most 400 memories; when full, the least important and oldest go first, but memories about the mystery are protected.",
          code: [
            "src/sim/memory/prune.ts#pruneMemories",
            "src/sim/memory/prune.ts#isProtectedMemory",
          ],
          show: `Mara has ${memoriesOf(world, MARA).length} memories`,
        },
      ];
    },
    questions: [
      {
        q: "Tom says exactly the same thing twice within a few minutes. What does Mara remember?",
        options: ["Two memories", "One memory with a count (×2)", "Nothing"],
        answer: 1,
        why: "The same observation again within the dedupe window merges into the last one; different words stay separate.",
      },
      {
        q: "Is the gift as important to Tom (watching) as to Mara (receiving)?",
        options: [
          "Yes, the same",
          "No: it matters more to the one it happened to",
          "Tom doesn't remember it",
        ],
        answer: 1,
        why: "The heuristic scores higher when the villager is a subject of the event.",
      },
    ],
  },

  "07-memory/02-recall.md": {
    intro:
      "Recall scores every memory on three things and keeps the best: here with real numbers for Mara's morning.",
    async run() {
      const world = tick(busyMorning(), 5 * 60);
      const memories = memoriesOf(world, MARA);
      const vectors = createMemoryVectors(createMockEmbedder());
      await vectors.ensure(memories);
      const query = await vectors.embedQuery("someone gave me bread");
      const scored = scoreMemories(
        memories,
        { now: world.time, vector: query.ok ? query.value : null },
        { vectorOf: (id) => vectors.get(id) },
      );
      const recalled = await recall(world, MARA, perceive(world, MARA), namesOf(world), {
        vectors,
        k: 3,
      });
      return [
        {
          title: "Recency: fades by the hour",
          text: "A memory's recency starts at 1 and decays each game hour.",
          code: ["src/sim/memory/recency.ts#recencyScore"],
          show: memories
            .map((m) => `${recencyScore(m, world.time).toFixed(2)}  ${m.text}`)
            .join("\n"),
        },
        {
          title: "Relevance: how close to the situation",
          text: 'With memory vectors, each memory is compared with a query about the situation (here, "someone gave me bread").',
          code: [
            "src/minds/memory/vectors.ts#createMemoryVectors",
            "src/minds/memory/relevance.ts#relevanceScore",
          ],
          show: scored.map((s) => `${s.relevance.toFixed(2)}  ${s.memory.text}`).join("\n"),
        },
        {
          title: "Weighted together",
          text: "Recency, importance and relevance are each scaled to 0–1 and added (equal weights by default).",
          code: ["src/minds/memory/retrieve.ts#scoreMemories"],
          show: scored
            .map(
              (s) =>
                `${s.score.toFixed(2)} = r ${s.recency.toFixed(2)} · i ${s.importance} · rel ${s.relevance.toFixed(2)}  ${s.memory.text}`,
            )
            .join("\n"),
        },
        {
          title: "The best few go in the prompt",
          text: "`recall` keeps the top k and writes them with how long ago they were.",
          code: [
            "src/minds/memory/recall.ts#recall",
            "src/minds/prompts/blocks/memories.ts#memoryBlock",
          ],
          show: memoryBlock(recalled, world.time),
        },
      ];
    },
    questions: [
      {
        q: "Without memory vectors, how does relevance count?",
        options: [
          "Every memory counts as equally relevant",
          "Recall fails",
          "Only the newest is used",
        ],
        answer: 0,
        why: "Relevance then plays no part; recency and importance decide.",
      },
      {
        q: "What three things decide which memories come to mind?",
        options: [
          "Length, age and speaker",
          "Recency, importance and relevance",
          "Importance only",
        ],
        answer: 1,
        why: "The Generative Agents recipe: each scaled to 0–1 and added with weights.",
      },
    ],
  },

  "07-memory/03-reflection.md": {
    intro:
      "Mara's night: questions about her day, beliefs from the answers, and tomorrow's goals (with her pinned goals kept).",
    async run() {
      // The mystery village: Mara has a pinned goal, kept whatever the model plans.
      const day = busyMorning(relicVillage());
      const late = queueDueReflections(tick(day, 16 * 60));
      const { brain, asked } = recordingBrain((call) => {
        const who = whoIn(call.messages.map((m) => m.content).join("\n"));
        if (call.purpose === REFLECTION_PURPOSES.questions)
          return { questions: [`What did Elda mean by the bread, as ${who} sees it?`] };
        if (call.purpose === REFLECTION_PURPOSES.insights)
          return {
            insights: [{ text: "Elda is kinder than she lets on.", about: ["Elda"] }],
            relationshipChanges: [{ person: "Elda", trust: 1 }],
          };
        if (call.purpose === REFLECTION_PURPOSES.planDay)
          return {
            goals: ["Thank Elda for the bread", "Open the chapel early"],
            opinionOfPlayer: "A stranger I haven't met yet.",
          };
        return undefined;
      });
      const after = await runReflections(late, brain, { cast });
      const mara = asked.filter((a) => whoIn(a.system) === "Mara");
      return [
        {
          title: "Queued at bedtime",
          world: late,
          text: "When a villager goes to sleep in the evening (or is still up at 23:00), a reflection is queued for that day.",
          code: [
            "src/sim/memory/reflection-jobs.ts#queueDueReflections",
            "src/sim/memory/reflection-jobs.ts#isReflectionTime",
          ],
          show: `${formatTime(late.time)}: ${queuedReflections(late)
            .map((j) => `${j.npcId} (day ${j.day})`)
            .join(", ")}`,
        },
        {
          title: "What is worth thinking about?",
          text: "The model sees the day's most important memories and asks itself up to three questions.",
          code: [
            "src/minds/reflection/reflect.ts#reflect",
            "src/minds/reflection/reflect.ts#dayMemories",
          ],
          show: mara[0]?.result ?? "",
        },
        {
          title: "Beliefs from the answers",
          text: "For each question, memories are recalled and the model writes beliefs, and small nudges to how it feels about people.",
          show: mara[1]?.result ?? "",
        },
        {
          title: "Tomorrow",
          text: "Goals for tomorrow and a line on the newcomer. Pinned goals (from the mystery) are kept whatever the model says.",
          code: ["src/minds/reflection/reflect.ts#applyReflection", "src/sim/goals.ts#mergeGoals"],
          show: lines(mara[2]?.result ?? "", `goals now: ${show(after.npcs[MARA]?.goals)}`),
        },
        {
          title: "Saved as memories",
          text: "Beliefs become `reflection` memories, important enough to come to mind in later decisions.",
          show: memoriesOf(after, MARA)
            .filter((m) => m.kind === "reflection")
            .map((m) => `(${m.importance}) ${m.text}`)
            .join("\n"),
        },
      ];
    },
    questions: [
      {
        q: "Reflection gives Mara new goals, but she has a pinned goal from the mystery. What happens to it?",
        options: [
          "It is replaced",
          "It is kept: pinned goals survive whatever the model says",
          "It is moved to the end of the day",
        ],
        answer: 1,
        why: "`mergeGoals` keeps pinned goals first.",
      },
      {
        q: "When does a villager reflect?",
        options: [
          "Every hour",
          "At bedtime in the evening, or at 23:00 if still awake",
          "Only when the player asks",
        ],
        answer: 1,
        why: "`isReflectionTime`: asleep from 18:00, or anyone still up at 23:00.",
      },
    ],
  },

  "07-memory/04-relationships.md": {
    intro:
      "How Mara feels about Elda and the newcomer: numbers moved by rules, shown to the model as words.",
    run() {
      const world = busyMorning();
      const before = relationshipOf(village(), MARA, ELDA);
      const after = relationshipOf(world, MARA, ELDA);
      const lied = applyRelationshipRule(world, MARA, PLAYER, "lied");
      return [
        {
          title: "Trust and affection",
          text: "Each villager has a trust and an affection score (−10 to 10) and a short note for every other villager and the player.",
          show: show({ maraToElda: before, maraToPlayer: relationshipOf(village(), MARA, PLAYER) }),
        },
        {
          title: "A gift moves affection",
          world: world,
          text: "Elda gave Mara bread: the `gift` rule adds 2 affection.",
          code: [
            "src/sim/actions/give.ts#execGive",
            "src/sim/relationships.ts#applyRelationshipRule",
          ],
          show: `affection ${before.affection} → ${after.affection}`,
        },
        {
          title: "A lie found out costs trust",
          text: "If Mara finds out the newcomer lied to her, trust drops by 3 (the `lied` rule, applied by the knowledge phase).",
          code: ["src/sim/relationships.ts#adjustRelationship"],
          show: `trust in the newcomer: ${relationshipOf(world, MARA, PLAYER).trust} → ${relationshipOf(lied, MARA, PLAYER).trust}`,
        },
        {
          title: "Shown as words",
          text: "The prompt never shows numbers; it describes the feelings.",
          code: [
            "src/minds/prompts/blocks/relationships.ts#relationshipBlock",
            "src/minds/prompts/blocks/relationships.ts#feelingWords",
          ],
          show: relationshipBlock(world.relationships[MARA], [ELDA, TOM, PLAYER], namesOf(world)),
        },
      ];
    },
    questions: [
      {
        q: "Does the model see Mara's trust as a number?",
        options: ["Yes, -10 to 10", "No: it is described in words", "Only for the player"],
        answer: 1,
        why: "`feelingWords` turns the numbers into phrases a small model handles better.",
      },
      {
        q: "What moves relationships besides reflection?",
        options: [
          "Nothing",
          "Fixed rules for events: a gift, a lie found out, a false accusation, help",
          "Random drift",
        ],
        answer: 1,
        why: "`RELATIONSHIP_RULES` lists them; reflection can add small nudges too.",
      },
    ],
  },
};
