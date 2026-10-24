import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { NpcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import type { NpcActor } from "../actors/npc-actor";
import type { BubbleLayer, Pin } from "./bubble-layer";

/** Inspector-only event thoughts. O(N) update, O(N) space, at most one cloud per villager. */
export function createThoughtBubbles(options: {
  layer: BubbleLayer;
  actors: ReadonlyMap<NpcId, NpcActor>;
  enabled: () => boolean;
  now: () => number;
}) {
  const clouds = new Map<NpcId, { pin: Pin; until: number }>();
  const clear = () => {
    for (const cloud of clouds.values()) cloud.pin.remove();
    clouds.clear();
  };
  return {
    events(events: readonly WorldEvent[]) {
      if (!options.enabled()) {
        clear();
        return;
      }
      for (const event of events) {
        if (event.type !== "thought") continue;
        const id = event.actorId as NpcId;
        const actor = options.actors.get(id);
        if (!actor || actor.opacity <= 0 || !actor.root.isEnabled()) continue;
        clouds.get(id)?.pin.remove();
        const element = document.createElement("div");
        element.className = "bubble bubble--thought";
        element.textContent = event.text;
        element.setAttribute("aria-label", `Thought: ${event.text}`);
        const pin = options.layer.pin(element, () => actor.position.add(new Vector3(0, 2.5, 0)), {
          side: "above",
          shrink: true,
        });
        clouds.set(id, { pin, until: options.now() + 6000 });
      }
    },
    update() {
      if (!options.enabled()) {
        clear();
        return;
      }
      for (const [id, cloud] of clouds) {
        const actor = options.actors.get(id);
        if (
          options.now() >= cloud.until ||
          !actor ||
          actor.opacity <= 0 ||
          !actor.root.isEnabled()
        ) {
          cloud.pin.remove();
          clouds.delete(id);
        }
      }
    },
    dispose: clear,
  };
}
