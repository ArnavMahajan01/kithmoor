import type { NpcId, ObjectId } from "@shared/ids";

/** Main-thread interaction seam: no Babylon objects cross into the overlay. */
export type WorldTarget =
  | { readonly kind: "object"; readonly targetId: ObjectId }
  | { readonly kind: "npc"; readonly targetId: NpcId };

export interface WorldInteraction {
  selected(): WorldTarget | null;
  request(): void;
  onInteract(listener: (target: WorldTarget) => void): () => void;
}
