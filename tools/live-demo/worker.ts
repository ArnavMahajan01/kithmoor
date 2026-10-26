import { createQueuedBrain } from "@brain/queue";
import { tick } from "@sim/scheduler";
import { learn } from "@sim/knowledge/knowledge";
import { spreadRumor } from "@sim/knowledge/rumors";
import { LANTERN_AT_MIDNIGHT, MARA_ARGUED_AGENT } from "@content/mysteries/stolen-relic";
import { createWorkerHost, STEP_MS } from "@bridge/worker-host";
import { startingWorld } from "@bridge/starting-world";
import { locationId, npcId, objectId } from "@shared/ids";
import { addMemory } from "@sim/memory/store";
import { createHarnessMockBrain } from "../sim-cli/mock-brain";
import { createCast } from "@minds/cast";
import { ALL_NPCS, STARTER_NPCS } from "@content/npcs";
import { createDemoBrain } from "./brain";
const scope = self as unknown as DedicatedWorkerGlobalScope;
const parameters = new URLSearchParams(scope.location.search);
const relaxed = parameters.has("relaxed");
const host = createWorkerHost({
  post: (message) => scope.postMessage(message),
  createBrain: (_id, _configuration, queueOptions) => {
    const brain = createQueuedBrain(
      parameters.has("sleep")
        ? createHarnessMockBrain({
            seed: 42,
            cast: createCast(parameters.has("full") ? ALL_NPCS : STARTER_NPCS),
            world: () => host.world()!,
          })
        : createDemoBrain(relaxed, parameters.has("slow") ? 9000 : 500, parameters.has("full")),
      queueOptions,
    );
    return { brain, model: "scripted-live-demo", provider: "mock", stats: brain.stats };
  },
  startingWorld(seed, mystery) {
    const base = startingWorld(seed, mystery, parameters.has("full") ? "full" : "starter");
    const initial = parameters.has("daycard")
      ? tick(base, 1379)
      : parameters.has("sleep")
        ? tick(base, 959)
        : parameters.has("arrival")
          ? tick(base, 26 * 60 - 1)
          : parameters.has("dawn")
            ? tick(base, 1438)
            : parameters.has("night")
              ? tick(base, 719)
              : base;
    const square = locationId("loc:square"),
      tom = npcId("npc:tom");
    let world = addMemory(initial, {
      npcId: tom,
      time: initial.time,
      kind: "observation",
      text: "Elda greeted me by the well yesterday.",
      importance: 5,
      subjects: [],
      sourceEventIds: [],
    });
    if (new URLSearchParams(scope.location.search).has("journal")) {
      world = learn(
        learn(world, "player", LANTERN_AT_MIDNIGHT, tom),
        "player",
        MARA_ARGUED_AGENT,
        npcId("npc:elda"),
      );
      world = spreadRumor(world, {
        speaker: npcId("npc:elda"),
        statement: "The old well glows at night.",
        factId: null,
        category: "unverified",
        listeners: ["player"],
      }).world;
    }
    return {
      ...world,
      npcs: Object.fromEntries(
        Object.entries(world.npcs).map(([id, npc]) => [
          id,
          { ...npc, location: parameters.has("full") ? npc.location : square },
        ]),
      ),
      placements: {
        ...world.placements,
        [objectId("obj:rope")]: { heldBy: "player" },
        [objectId("obj:fishing-rod")]: { heldBy: tom },
      },
    };
  },
});
scope.addEventListener("message", (event: MessageEvent<unknown>) => {
  host.receive(event.data);
  if (
    typeof event.data === "object" &&
    event.data !== null &&
    "type" in event.data &&
    event.data.type === "init"
  )
    host.receive({ type: "pause" });
});
scope.addEventListener("error", (event: ErrorEvent) => {
  event.preventDefault();
  host.reportError(event.error ?? event.message);
});
scope.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
  event.preventDefault();
  host.reportError(event.reason);
});
setInterval(() => host.step(), STEP_MS);
