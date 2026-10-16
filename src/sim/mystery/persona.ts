import type { NpcId } from "@shared/ids";
import type { WorldState } from "../world";

/**
 * The line the running mystery adds to a villager's persona (spec 175), such as what weighs on the culprit; "" when
 * there is none. O(1).
 */
export function personaNoteOf(world: Pick<WorldState, "mystery">, npc: NpcId): string {
  return world.mystery?.personaNotes[npc] ?? "";
}
