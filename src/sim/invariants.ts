import { entriesOf, compareStrings, sortedKeys } from "@shared/records";
import { PLAYER, type ActorId } from "./actors";
import { compareTime, formatTime } from "./clock";
import { CARRY_LIMIT } from "./inventory";
import { missingPlacements, validatePlacements } from "./placement";
import type { WorldState } from "./world";

// Catches impossible states early. The checker only reports; it never repairs anything. Tests run it, and
// the tick scheduler runs it after every tick in dev builds (scheduler.ts).

/**
 * Every rule the world must always satisfy, as one message per violation (empty means the world is sound):
 * - every object has exactly one placement, and every placement belongs to an object
 * - containers hold only containable things within capacity, and nothing is inside itself
 * - every placement points at a real location, villager, or container
 * - every actor is at a known location, and carries no more than the carry limit
 * - event times never go backwards
 * Time O(N + P log P + A + M) for N objects, P placements, A actors, and M events. Space O(N + P + A).
 */
export function checkInvariants(world: WorldState): string[] {
  const violations: string[] = [];

  const placed = validatePlacements(world.objects, world.placements, {
    locations: world.graph.locations,
    npcs: world.npcs,
  });
  if (!placed.ok) violations.push(...placed.error);
  violations.push(...missingPlacements(world.objects, world.placements));

  for (const id of sortedKeys(world.npcs)) {
    const npc = world.npcs[id];
    if (!npc) continue;
    if (npc.id !== id) violations.push(`villager ${id} has a state with id ${npc.id}`);
    if (!world.graph.locations[npc.location]) {
      violations.push(`${id} is at unknown location ${npc.location}`);
    }
  }
  if (world.player.id !== PLAYER) violations.push(`the player's state has id ${world.player.id}`);
  if (!world.graph.locations[world.player.location]) {
    violations.push(`${PLAYER} is at unknown location ${world.player.location}`);
  }

  violations.push(...carryLimitViolations(world));

  for (let i = 1; i < world.events.length; i++) {
    const before = world.events[i - 1];
    const after = world.events[i];
    if (before && after && compareTime(before.time, after.time) > 0) {
      violations.push(
        `event times go backwards: ${before.id} at ${formatTime(before.time)} comes before ${after.id} at ${formatTime(after.time)}`,
      );
    }
  }
  return violations;
}

/** Counts held objects per actor in one pass over placements. Time O(P + A log A), space O(A). */
function carryLimitViolations(world: WorldState): string[] {
  const counts = new Map<ActorId, number>();
  for (const [, placement] of entriesOf(world.placements)) {
    if ("heldBy" in placement) {
      counts.set(placement.heldBy, (counts.get(placement.heldBy) ?? 0) + 1);
    }
  }
  return [...counts]
    .filter(([, count]) => count > CARRY_LIMIT)
    .sort(([a], [b]) => compareStrings(a, b))
    .map(([actor, count]) => `${actor} carries ${count} items but the limit is ${CARRY_LIMIT}`);
}

/** Throws one error listing every violation. Meant for tests and dev builds, not for production. */
export function assertInvariants(world: WorldState): void {
  const violations = checkInvariants(world);
  if (violations.length > 0) {
    throw new Error(
      `World invariants violated:\n${violations.map((violation) => `  - ${violation}`).join("\n")}`,
    );
  }
}
