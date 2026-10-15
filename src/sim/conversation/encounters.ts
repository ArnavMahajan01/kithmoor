import type { NpcId } from "@shared/ids";
import { compareStrings, sortedKeys } from "@shared/records";
import type { WorldState } from "../world";
import { cooledDown } from "./cooldown";
import { isFreeToTalk } from "./free";

// Noticing when two villagers could talk (spec 153): both at the same place, both free (`isFreeToTalk`), and not
// talked to each other too recently (spec 154). It only finds the pairs; whether they talk is up to them.

/** Two villagers who could start a conversation, `a` before `b` in id order. */
export interface Encounter {
  readonly a: NpcId;
  readonly b: NpcId;
}

/**
 * Every pair of villagers at the same place who are both free and past their cooldown, sorted by `a` then `b`, so the
 * order is always the same. Time O(N log N + P²) for N villagers and P free villagers at one place (a handful).
 */
export function findEncounters(world: WorldState): Encounter[] {
  const byPlace = new Map<string, NpcId[]>();
  for (const id of sortedKeys(world.npcs)) {
    const npc = world.npcs[id];
    if (!npc || !isFreeToTalk(world, id)) continue;
    const here = byPlace.get(npc.location);
    if (here) here.push(id);
    else byPlace.set(npc.location, [id]);
  }
  const pairs: Encounter[] = [];
  for (const ids of byPlace.values()) {
    for (const [index, a] of ids.entries()) {
      for (const b of ids.slice(index + 1)) {
        if (cooledDown(world, a, b)) pairs.push({ a, b });
      }
    }
  }
  return pairs.sort((x, y) => compareStrings(x.a, y.a) || compareStrings(x.b, y.b));
}
