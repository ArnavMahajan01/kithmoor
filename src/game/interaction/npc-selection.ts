import "@babylonjs/core/Culling/ray";
import { PointerEventTypes } from "@babylonjs/core/Events/pointerEvents";
import type { Scene } from "@babylonjs/core/scene";
import type { NpcId } from "@shared/ids";
import type { NpcActor } from "../actors/npc-actor";

/** Closest picked surface wins, so scenery occludes villagers. O(N) per click, O(1) space. */
export function createNpcSelection(
  scene: Scene,
  actors: ReadonlyMap<NpcId, NpcActor>,
  select: (id: NpcId) => void,
): () => void {
  const observer = scene.onPointerObservable.add((info) => {
    if (info.type !== PointerEventTypes.POINTERPICK || info.event.button !== 0) return;
    const mesh = info.pickInfo?.pickedMesh;
    if (!mesh) return;
    for (const actor of actors.values()) {
      if (actor.opacity > 0 && mesh.isDescendantOf(actor.root)) {
        select(actor.id);
        return;
      }
    }
  });
  return () => {
    scene.onPointerObservable.remove(observer);
  };
}
