import type { WorldState } from "@sim/world";
import { createAdaptiveTime } from "@bridge/adaptive-time";
import { isHeavyWorkWindow } from "@minds/performance/night-work";
import { createCallBudget } from "@brain/call-budget";
import { providerMaxConcurrent } from "@brain/factory";
import { buildQuestionsPrompt } from "@minds/prompts/reflection";
import { followRoutine, ROUTINE_MODE } from "@minds/performance/routine-mode";
import { STARTER_NPCS } from "@content/npcs";
import { distanceThinkEligibility, distanceThinkGap } from "@minds/performance/thinking-lod";
import { startThinking, finishThinking } from "@sim/thinking";
import { tick } from "@sim/scheduler";
import { createBrainQueue } from "@brain/queue";
import { createStarterWorld } from "@bridge/starting-world";
import { TOM, MARA } from "@content/npcs/ids";
import { FOREST_EDGE } from "@content/locations";
import { nearbyLocations, npcPriority } from "@minds/performance/distance";
import { ok } from "@shared/result";
import type { Walkthroughs } from "./types";
export const PERFORMANCE: Walkthroughs = {
  "28-performance/00-overview.md": {
    intro: "Serve nearby thinking first while applying results in a stable order.",
    async run() {
      const initial = createStarterWorld(42);
      const world: WorldState = {
        ...initial,
        npcs: {
          ...initial.npcs,
          [TOM]: { ...initial.npcs[TOM]!, location: initial.player.location },
          [MARA]: { ...initial.npcs[MARA]!, location: FOREST_EDGE },
        },
      };
      const routine = followRoutine(
        initial,
        TOM,
        STARTER_NPCS.find((profile) => profile.id === TOM)!,
        ROUTINE_MODE,
      );
      const nearby = nearbyLocations(world);
      const later = tick(finishThinking(startThinking(world, MARA), MARA, true), 30);
      const queue = createBrainQueue(),
        served: string[] = [];
      let release = () => {};
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const running = queue.run({
        priority: "background",
        start: async () => {
          await gate;
          return ok(0);
        },
      });
      const far = queue.run({
        priority: "far",
        start: () => Promise.resolve(ok(served.push("far"))),
      });
      const near = queue.run({
        priority: "near",
        start: () => Promise.resolve(ok(served.push("near"))),
      });
      release();
      await Promise.all([running, far, near]);
      const profile = STARTER_NPCS.find((p) => p.id === TOM)!;
      const first = buildQuestionsPrompt({ profile, memories: [], now: initial.time });
      const changed = buildQuestionsPrompt({ profile, memories: [], now: { day: 2, minute: 10 } });
      const adaptive = createAdaptiveTime();
      const heldWorld = {
        ...world,
        npcs: { ...world.npcs, [TOM]: { ...world.npcs[TOM]!, thinking: true } },
      };
      adaptive.observe(heldWorld, 0);
      const delayedFactor = adaptive.observe(heldWorld, 6000);
      const budget = createCallBudget(() => 360, { maxCallsPerGameHour: 1 });
      const limited = createBrainQueue({ admission: budget });
      await limited.run({ priority: "far", start: () => Promise.resolve(ok(1)) });
      const deferred = await limited.run({
        priority: "background",
        start: () => Promise.resolve(ok(2)),
      });
      return [
        {
          title: "Measure capacity and counters",
          text: "The active provider selects its configured capacity. Other provider limits do not affect it. F3 observes live Babylon/worker counters. bench:models separately runs twenty fixed decision prompts per installed model, reporting latency and schema validity. This local walkthrough does not call a model.",
          code: ["src/brain/factory.ts#providerMaxConcurrent"],
          show: JSON.stringify({
            queue: limited.stats(),
            hour: budget.stats(),
            capacity: providerMaxConcurrent({
              BRAIN_PROVIDER: "ollama",
              OLLAMA_URL: "http://localhost:11434",
              OLLAMA_MODEL: "local",
              OLLAMA_MAX_CONCURRENT: 2,
            }),
          }),
        },
        {
          title: "Keep the character prefix; schedule heavy work",
          text: "The fixed identity stays in the system message while the day changes in the user context. This checks prefix stability, not backend cache hits. Heavy reflection/importance work separately prefers midnight–05:00.",
          code: ["src/minds/prompts/reflection.ts#buildQuestionsPrompt"],
          show: JSON.stringify({
            sameSystem: first.system === changed.system,
            heavyAtNoon: isHeavyWorkWindow({ day: 1, minute: 720 }),
            heavyAtMidnight: isHeavyWorkWindow({ day: 2, minute: 0 }),
            system: first.system,
          }),
        },
        {
          title: "Routine without a summary call",
          text: "A checked wait starts the authored routine activity and records a short observation of starting it. Pinned mystery goals are excluded from this overload path.",
          code: ["src/minds/performance/routine-mode.ts#followRoutine"],
          show: JSON.stringify(routine.memories[TOM]?.[0]),
          world: routine,
        },
        {
          title: "Distant decisions wait longer",
          text: "After thirty game minutes, distant Mara is still inside the ninety-minute interval. Nearby Tom keeps the normal path. Existing plans and player replies are not held by this gate.",
          code: ["src/minds/performance/thinking-lod.ts#distanceThinkEligibility"],
          show: JSON.stringify({
            nearGap: distanceThinkGap("near", 30),
            farGap: distanceThinkGap("far", 30),
            eligible: [...distanceThinkEligibility(later, [TOM, MARA])],
          }),
        },
        {
          title: "A location and its neighbours",
          text: "Build the nearby set once from the named-place graph, without reading 3D coordinates.",
          code: ["src/minds/performance/distance.ts#nearbyLocations"],
          show: [...nearby].map((id) => world.graph.locations[id]?.name).join(", "),
          world,
        },
        {
          title: "Classify nearby waiting",
          text: "Tom at the player's location is near. Mara at Forest Edge is far from the square. A nearby thought delayed beyond five real seconds temporarily halves the clock.",
          code: ["src/minds/performance/distance.ts#npcPriority"],
          show: JSON.stringify({
            delayedFactor,
            Tom: npcPriority(world, TOM, nearby),
            Mara: npcPriority(world, MARA, nearby),
          }),
        },
        {
          title: "Defer without a fallback",
          text: "After one admitted job, the one-call game-hour allowance defers background work before its adapter starts. Player and near remain exempt.",
          code: ["src/brain/call-budget.ts#createCallBudget"],
          show: JSON.stringify({ budget: budget.stats(), deferred }),
        },
        {
          title: "Serve near, apply by ID",
          text: "The queue actually serves near before far. The mind loop separately applies NPC answers in stable ID order.",
          code: ["src/minds/mind-loop.ts#runMindStepOn"],
          show: JSON.stringify(served),
        },
      ];
    },
    questions: [
      {
        q: "Which villagers are near?",
        options: [
          "At the player's location or one graph edge away",
          "Within two screen pixels",
          "Every villager with a pending thought",
        ],
        answer: 0,
        why: "Named simulation places define this priority; the renderer does not decide it.",
      },
      {
        q: "Does near priority cancel a far request already running?",
        options: [
          "Yes, every time",
          "No, it changes the order of waiting work",
          "Only during daytime",
        ],
        answer: 1,
        why: "The queue is non-preemptive; cancelled work requires its own AbortSignal.",
      },
    ],
  },
};
