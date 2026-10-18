import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { NpcId, ObjectId } from "@shared/ids";

export interface Interactable {
  readonly id: NpcId | ObjectId;
  readonly kind: "npc" | "object";
  /** Feet or object interaction point, read live so moving targets cannot leave stale highlights. */
  readonly position: () => Vector3;
  readonly markerPosition?: () => Vector3;
  readonly enabled?: () => boolean;
}
export interface InteractEvent {
  readonly type: "interact";
  readonly targetId: NpcId | ObjectId;
  readonly kind: "npc" | "object";
}
export interface PlayerInteraction {
  readonly selected: Interactable | null;
  register(target: Interactable): () => void;
  onInteract(listener: (event: InteractEvent) => void): () => void;
  update(): void;
  request(): void;
  dispose(): void;
}
export const INTERACT_RADIUS = 1.5;
/** A 60-degree half cone around the model's forward direction. */
export const INTERACT_FACING_DOT = 0.5;

/** O(T) per selection, O(T + L) storage for targets and listeners. T is about ten villagers plus visible objects. */
export function createPlayerInteraction(player: {
  readonly position: Vector3;
  readonly yaw: () => number;
}): PlayerInteraction {
  const targets = new Map<string, Interactable>();
  const listeners = new Set<(event: InteractEvent) => void>();
  let selected: Interactable | null = null;
  function update() {
    selected = null;
    let nearest = Infinity;
    const yaw = player.yaw();
    for (const target of targets.values()) {
      if (target.enabled && !target.enabled()) continue;
      const p = target.position();
      const dx = p.x - player.position.x,
        dz = p.z - player.position.z;
      const dy = p.y - player.position.y;
      const distance = dx * dx + dy * dy + dz * dz;
      const across = Math.hypot(dx, dz);
      if (
        distance > INTERACT_RADIUS ** 2 ||
        (across > 0.001 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / across < INTERACT_FACING_DOT)
      )
        continue;
      if (distance < nearest || (distance === nearest && selected && target.id < selected.id)) {
        nearest = distance;
        selected = target;
      }
    }
  }
  return {
    get selected() {
      return selected;
    },
    register(target) {
      targets.set(target.id, target);
      return () => {
        if (targets.get(target.id) === target) targets.delete(target.id);
        update();
      };
    },
    onInteract(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update,
    request() {
      update();
      if (!selected) return;
      const event: InteractEvent = { type: "interact", targetId: selected.id, kind: selected.kind };
      for (const listener of listeners) listener(event);
    },
    dispose() {
      targets.clear();
      listeners.clear();
      selected = null;
    },
  };
}
