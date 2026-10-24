import { addMemory } from "../../src/sim/memory/store";
import { createMockBrain } from "../../src/brain/adapters/mock";
import type { Brain } from "../../src/brain/types";
import { createSimClient, type WorkerLike } from "../../src/bridge/sim-client";
import { createWorkerHost } from "../../src/bridge/worker-host";
import { startingWorld } from "../../src/bridge/starting-world";
import { npcId, objectId } from "../../src/shared/ids";
import { createLogger } from "../../src/shared/logger";
import { mountUi } from "../../src/ui/mount";
import { applyUiScale } from "../../src/ui/styles/scale";
import backdrop from "./village-backdrop.jpg";

/** Real overlay/worker/sim, scripted replies and fixed target selection. Dev preview only. */
export async function mountDialoguePreview(host: HTMLElement): Promise<void> {
  const tom = npcId("npc:tom"),
    rope = objectId("obj:rope"),
    rod = objectId("obj:fishing-rod");
  document.body.style.background = `url(${backdrop}) center / cover fixed`;
  const badge = document.createElement("p");
  badge.textContent = "Dialogue preview · scripted model · fixed nearby target · reload to restart";
  badge.style.cssText =
    "position:fixed;top:80px;right:16px;z-index:200;padding:8px;background:var(--bg-panel);color:var(--text-primary);font:14px sans-serif";
  document.body.append(badge);
  let turn = 0;
  const lines = [
    "Morning, newcomer. The river is quiet today. How can I help?",
    "Here, you can borrow my fishing rod. Bring it back when you're done.",
  ];
  const mock = createMockBrain((call) => {
    if (new URLSearchParams(location.search).has("inspector") && call.purpose === "decision")
      return {
        thought: "The river should be quiet enough to fish.",
        intent: "Go fishing",
        say: null,
        plan: [{ type: "wait", minutes: 30, activity: "fishing" }],
      };
    if (call.purpose === "reply")
      return {
        say: lines[Math.min(turn++, 1)],
        thought: "A friendly visitor.",
        endConversation: turn > 1,
        offer: turn > 1 ? "fishing rod" : null,
      };
    if (call.purpose === "quick-replies")
      return {
        options: ["Could I borrow your rod?", "Have you heard any news?", "How is the fishing?"],
      };
    return undefined;
  });
  const brain: Brain = {
    async think(request) {
      if (request.purpose === "reply") {
        await new Promise((resolve) => setTimeout(resolve, 600));
        const line = lines[Math.min(turn, 1)] ?? "Hello.";
        for (let length = 5; length < line.length; length += 8) {
          if (request.signal?.aborted) break;
          request.onSay?.(line.slice(0, length));
          await new Promise((resolve) => setTimeout(resolve, 80));
        }
      }
      return mock.think(request);
    },
  };
  const logger = createLogger("dialogue-preview", { sink: () => {} });
  const worker: WorkerLike = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage: (message) => sim.receive(message),
    terminate() {},
  };
  const sim = createWorkerHost({
    logger,
    createBrain: () => ({ brain, model: "scripted-preview" }),
    startingWorld: () => {
      const initial = startingWorld(42, "stolen-relic");
      const world = new URLSearchParams(location.search).has("inspector")
        ? addMemory(initial, {
            npcId: tom,
            time: initial.time,
            kind: "observation",
            text: "The river was quiet this morning.",
            importance: 4,
            subjects: [],
            sourceEventIds: [],
          })
        : initial;
      const npc = world.npcs[tom];
      if (!npc) throw new Error("No Tom");
      return {
        ...world,
        npcs: { ...world.npcs, [tom]: { ...npc, location: world.player.location } },
        placements: { ...world.placements, [rope]: { heldBy: "player" }, [rod]: { heldBy: tom } },
      };
    },
    post: (message) =>
      worker.onmessage?.({ data: structuredClone(message) } as MessageEvent<unknown>),
  });
  const client = createSimClient({ createWorker: () => worker, logger });
  const ready = await client.start({ seed: 42, mystery: "stolen-relic" });
  const ui = mountUi(host);
  ui.setSimClient(client, ready);
  ui.setWorldInteraction?.({
    selected: () => ({ kind: "npc", targetId: tom }),
    request() {},
    onInteract: () => () => {},
  });
  if (!new URLSearchParams(location.search).has("inspector"))
    client.send({ type: "talk", to: tom });
  const timer = setInterval(() => sim.step(), 100);
  const params = new URLSearchParams(location.search);
  const root = host.querySelector<HTMLElement>(".ui-root");
  const noArt = new MutationObserver(() => {
    if (root?.classList.contains("ui-art")) root.classList.remove("ui-art");
  });
  if (root) {
    if (params.get("scale") === "1.5") applyUiScale(root, 1.5);
    else applyUiScale(root, 1);
    if (params.has("noart")) {
      root.classList.remove("ui-art");
      noArt.observe(root, { attributes: true, attributeFilter: ["class"] });
    }
  }
  window.addEventListener(
    "pagehide",
    () => {
      clearInterval(timer);
      noArt.disconnect();
      ui.dispose();
      client.stop();
    },
    { once: true },
  );
}
