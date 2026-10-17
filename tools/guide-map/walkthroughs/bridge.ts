// Walkthroughs for the 13-worker-bridge guides: the real worker host, driven step by step in this thread instead of a
// timer (exactly as its tests do), and the sim client talking to it through an in-process worker.

import { createMockBrain } from "@brain/adapters/mock";
import type { Brain } from "@brain/types";
import { DECISION_PURPOSE } from "@minds/decide/decide";
import { npcId } from "@shared/ids";
import { createLogger } from "@shared/logger";
import { formatTime } from "@sim/clock";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import type { FromWorker, ToWorker } from "@bridge/protocol";
import { createSimClient, type WorkerLike } from "@bridge/sim-client";
import { createWorkerHost, STEP_MS, type WorkerHostOptions } from "@bridge/worker-host";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

const quiet = createLogger("walkthrough", { sink: () => {} });
const INIT: ToWorker = { type: "init", seed: 42, mystery: "stolen-relic" };
const STEPS_PER_MINUTE = 1000 / STEP_MS;

/** Every villager answers with a short greeting. */
const greeter = () =>
  createMockBrain((call) =>
    call.purpose === DECISION_PURPOSE
      ? { thought: "Another day.", intent: "greet whoever comes by", say: "Morning!", plan: [] }
      : undefined,
  );

/** A brain that holds every call until `open` is called. */
function gated(inner: Brain): { brain: Brain; open: () => void } {
  let open = () => {};
  const gate = new Promise<void>((resolve) => (open = resolve));
  return {
    brain: {
      think: async (request) => {
        await gate;
        return inner.think(request);
      },
    },
    open,
  };
}

/** A worker host in this thread, with every message it sends kept in `posted`. */
function host(brain: Brain, extra: Partial<WorkerHostOptions> = {}) {
  const posted: FromWorker[] = [];
  const h = createWorkerHost({
    post: (message) => posted.push(message),
    createBrain: () => ({ brain, model: "mock" }),
    logger: quiet,
    ...extra,
  });
  const of = <T extends FromWorker["type"]>(type: T) =>
    posted.filter((m): m is Extract<FromWorker, { type: T }> => m.type === type);
  const steps = (count: number) => {
    for (let i = 0; i < count; i += 1) h.step();
  };
  const now = () => {
    const world = h.world();
    return world ? formatTime(world.time) : "(not started)";
  };
  return { h, posted, of, steps, now };
}

const world = (h: { world: () => WorldState | null }): WorldState => {
  const w = h.world();
  if (!w) throw new Error("the host has not started");
  return w;
};

export const BRIDGE: Walkthroughs = {
  "13-worker-bridge/00-overview.md": {
    intro:
      "The worker's side of one short game: start it, watch the first second, and ask for a villager's mind.",
    run() {
      const { h, posted, of, steps, now } = host(greeter());
      h.receive(INIT);
      const ready = of("ready")[0];
      const first = of("snapshot")[0]?.snapshot;
      const started = now();
      steps(STEPS_PER_MINUTE);
      const types = posted.map((m) => m.type);
      h.receive({ type: "inspectNpc", npcId: npcId("npc:mara") });
      const mind = of("npcMind")[0]?.mind;
      return [
        {
          title: "init builds the world and the brain",
          world: world(h),
          text: "The main thread sends `init`; the worker builds the starter village with the mystery, makes the brain (the offline mock unless the build says otherwise) and answers `ready` with the names that never change.",
          code: [
            "src/bridge/worker-host.ts#createWorkerHost",
            "src/bridge/starting-world.ts#startingWorld",
          ],
          show: show({
            model: ready?.model,
            time: started,
            places: ready?.places.length,
            people: ready?.people.map((p) => p.name),
            things: ready?.things.length,
          }),
        },
        {
          title: "A snapshot: only what drawing needs",
          text: "Where everyone is, what they are doing, who is thinking, what can be seen and how it looks, and the player. No memories, no knowledge. It goes out four times a second.",
          code: ["src/bridge/render-snapshot.ts#buildRenderSnapshot"],
          show: lines(
            `${new TextEncoder().encode(JSON.stringify(first)).length} bytes`,
            show(first?.actors[0]),
          ),
        },
        {
          title: "One real second",
          world: world(h),
          text: "Ten 100 ms steps: the clock moves 1 game minute, the villagers due think (the mock answers at once), and the new events go out in one batch after each change.",
          code: [
            "src/sim/scheduler.ts#tick",
            "src/minds/mind-loop.ts#runMindStepOn",
            "src/sim/event-log.ts#eventsAfter",
          ],
          show: lines(
            `now ${now()}`,
            `messages: ${[...new Set(types)].join(", ")}`,
            `events sent: ${of("events").reduce((n, m) => n + m.events.length, 0)}`,
          ),
        },
        {
          title: "Every message is checked",
          text: "Both sides parse what they receive with Zod: `ToWorkerSchema` in the worker, `FromWorkerSchema` in the client. A bad message becomes an `error` message, never a crash.",
          code: ["src/bridge/protocol.ts#describeIssues"],
          show: (() => {
            h.receive({ type: "setSpeed", minutesPerSecond: 0 });
            return show(of("error").at(-1));
          })(),
        },
        {
          title: "A villager's mind, on request",
          text: "The Mind Inspector will ask for one villager at a time (`inspectNpc`); it is never part of a snapshot.",
          code: ["src/bridge/npc-mind.ts#inspectNpc"],
          show: show({
            intent: mind?.intent,
            goals: mind?.goals,
            relationships: mind?.relationships.length,
          }),
        },
      ];
    },
    questions: [
      {
        q: "Why does the simulation run in a worker?",
        options: [
          "So the screen never waits on the simulation or a model call",
          "Because Phaser can't import TypeScript",
          "To make the simulation random",
        ],
        answer: 0,
        why: "The worker hosts sim, minds and brain; the main thread only draws and takes input.",
      },
      {
        q: "Where does a villager's memory reach the main thread?",
        options: [
          "In every snapshot",
          "Only when the main thread asks with inspectNpc",
          "In the ready message",
        ],
        answer: 1,
        why: "Snapshots carry only what drawing needs, so they stay small; minds are asked for one at a time.",
      },
    ],
  },

  "13-worker-bridge/01-worker-and-client.md": {
    intro:
      "Model answers that take a while: the clock keeps going, and the answers land on the world as it is when they come back.",
    async run() {
      const { brain, open } = gated(greeter());
      const { h, of, steps, now } = host(brain);
      h.receive(INIT);
      steps(1);
      const waiting = of("thinking").at(-1)?.npcIds ?? [];
      const before = now();
      steps(3 * STEPS_PER_MINUTE);
      const during = now();
      const stillThinking = of("thinking").at(-1)?.npcIds ?? [];
      open();
      await h.idle();
      const after = world(h);
      steps(STEPS_PER_MINUTE);
      await h.idle();
      const said = of("events")
        .flatMap((m) => m.events)
        .filter((e) => e.type === "said")
        .slice(0, 2);

      let calls = 0;
      const failing = host(greeter(), {
        tick: (w, minutes) => {
          calls += 1;
          if (calls === 1) throw new Error("a test error in the tick");
          return tick(w, minutes);
        },
      });
      failing.h.receive(INIT);
      failing.steps(3 * STEPS_PER_MINUTE);

      const inProcess: WorkerLike = {
        onmessage: null,
        onerror: null,
        onmessageerror: null,
        postMessage: (message) => client.h.receive(structuredClone(message)),
        terminate: () => {},
      };
      const client = host(greeter(), {
        post: (message) =>
          inProcess.onmessage?.({ data: structuredClone(message) } as MessageEvent),
      });
      const sim = createSimClient({ createWorker: () => inProcess, logger: quiet });
      const ready = await sim.start({ seed: 42, mystery: "stolen-relic" });

      return [
        {
          title: "Who is waiting on the model",
          text: "The first step starts a round: the villagers due are marked thinking and their calls go out. This brain holds every answer back.",
          code: ["src/minds/mind-loop.ts#runMindStepOn", "src/sim/thinking.ts#startThinking"],
          show: lines(`now ${before}`, `thinking: ${waiting.join(", ")}`),
        },
        {
          title: "The clock doesn't wait",
          text: "Thirty more steps: three game minutes pass while the calls are still out. The loop never awaits a model call.",
          code: ["src/sim/scheduler.ts#tick"],
          show: `now ${during}, still thinking: ${stillThinking.join(", ") || "nobody"}`,
        },
        {
          title: "Answers land on the live world",
          world: after,
          text: "When the answers come back, each is applied to the world as it is then, read through a `WorldRef`, so the three minutes of ticks are kept, not undone.",
          code: ["src/minds/world-ref.ts#worldRef", "src/minds/decide/apply.ts#applyDecision"],
          show: lines(
            `now ${now()}`,
            `thinking: ${Object.values(after.npcs).filter((n) => n.thinking).length}`,
            ...said.map((e) => `said: ${e.type === "said" ? e.text : ""}`),
          ),
        },
        {
          title: "An error doesn't stop the village",
          text: "A step that throws is reported as an `error` message and the loop carries on; only three failed steps in a row pause it.",
          code: ["src/bridge/worker-host.ts#createWorkerHost"],
          show: lines(show(failing.of("error")), `then: ${failing.now()}`),
        },
        {
          title: "The client the game will use",
          text: "`createSimClient` starts the worker, sends typed messages and checks every reply with `FromWorkerSchema` before handing it on. Here the worker is the same host, in this thread.",
          code: ["src/bridge/sim-client.ts#createSimClient"],
          show: show({ ready: ready.type, model: ready.model, people: ready.people.length }),
        },
      ];
    },
    questions: [
      {
        q: "What happens to game time while a model call is pending?",
        options: [
          "It stops until the answer comes",
          "It keeps moving; the answer is applied when it arrives",
          "It rewinds when the answer comes",
        ],
        answer: 1,
        why: "Ticks run every 100 ms on their own; model work runs beside them (invariant 4).",
      },
      {
        q: "Why do the minds' async steps read the world through a WorldRef?",
        options: [
          "To copy the world faster",
          "So an answer is applied to the world as it is now, not to an old copy that would undo the ticks",
          "So the model can change the world directly",
        ],
        answer: 1,
        why: "A step that returned a world copied before its await would erase every tick that happened meanwhile.",
      },
      {
        q: "What does the worker do when a step throws?",
        options: [
          "Crashes silently",
          "Posts an error message and keeps running, pausing only if steps keep failing",
          "Reloads the page",
        ],
        answer: 1,
        why: "Errors never kill the loop silently (spec 206).",
      },
    ],
  },
};
