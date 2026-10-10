import type { LocationId, NpcId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { markPerceived, perceive } from "@sim/perception";
import { renderPerception, type NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";

// Ways to poke the world from the viewer that the real actions do not cover. Teleporting is the one hand edit left:
// it puts a villager somewhere without walking, to set up a scene. Everything else goes through the real actions.

/** Dev edit: puts a villager at a location without walking there. */
export function moveVillager(
  world: WorldState,
  id: NpcId,
  to: LocationId,
): Result<WorldState, string> {
  const npc = world.npcs[id];
  if (!npc) return err(`unknown villager ${id}`);
  if (!world.graph.locations[to]) return err(`unknown location ${to}`);
  return ok({ ...world, npcs: { ...world.npcs, [id]: { ...npc, location: to } } });
}

/** The villager looks around: returns what they saw and heard, and remembers it so it isn't repeated. */
export function look(
  world: WorldState,
  id: NpcId,
  names: NameLookup,
): Result<{ world: WorldState; text: string }, string> {
  if (!world.npcs[id]) return err(`unknown villager ${id}`);
  const perception = perceive(world, id);
  return ok({
    world: markPerceived(world, id, perception),
    text: renderPerception(perception, names),
  });
}
