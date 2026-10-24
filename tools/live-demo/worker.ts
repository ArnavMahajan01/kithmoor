import { createWorkerHost, STEP_MS } from "@bridge/worker-host";
import { startingWorld } from "@bridge/starting-world";
import { locationId, npcId, objectId } from "@shared/ids";
import { addMemory } from "@sim/memory/store";
import { createDemoBrain } from "./brain";
const scope = self as unknown as DedicatedWorkerGlobalScope;
const host = createWorkerHost({
  post: (message) => scope.postMessage(message),
  createBrain: () => ({ brain: createDemoBrain(), model: "scripted-live-demo" }),
  startingWorld(seed, mystery) {
    const initial = startingWorld(seed, mystery);
    const square = locationId("loc:square"),
      tom = npcId("npc:tom");
    const world = addMemory(initial, {
      npcId: tom,
      time: initial.time,
      kind: "observation",
      text: "Elda greeted me by the well yesterday.",
      importance: 5,
      subjects: [],
      sourceEventIds: [],
    });
    return {
      ...world,
      npcs: Object.fromEntries(
        Object.entries(world.npcs).map(([id, npc]) => [id, { ...npc, location: square }]),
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
