import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { EventId, FactId } from "@shared/ids";
import { PLAYER, ActorIdSchema, type ActorId } from "../actors";
import { GameTimeSchema } from "../clock";
import { applyRelationshipRule } from "../relationships";
import type { WorldState } from "../world";
import { FactIdSchema } from "./facts";

// Every lie told, one record per listener (spec 151). A lie is a false fact said by someone who believes the truth it
// contradicts (claims.ts decides). The listener does not know they were lied to: nothing changes for them until they
// learn the truth themselves, and then they trust the liar less (`RELATIONSHIP_RULES.lied`, trust -3).

export const LieSchema = z.strictObject({
  speaker: ActorIdSchema,
  listener: ActorIdSchema,
  /** The false fact that was asserted. */
  factId: FactIdSchema,
  time: GameTimeSchema,
  /** The `said` event the lie was in. */
  saidEventId: idSchema("evt"),
  /** Set once the listener has learned a fact the lie contradicts. */
  discovered: z.boolean(),
});

export type Lie = z.infer<typeof LieSchema>;

/**
 * Returns a new world with a lie recorded for each listener (never the speaker). A listener already lied to about the
 * same fact by the same speaker, and not yet the wiser, is not recorded twice, so finding out costs trust once.
 * Time O(L * X) for L listeners and X lies so far.
 */
export function recordLie(
  world: WorldState,
  speaker: ActorId,
  factId: FactId,
  listeners: readonly ActorId[],
  saidEventId: EventId,
): WorldState {
  const added: Lie[] = [];
  for (const listener of listeners) {
    if (listener === speaker) continue;
    const known = world.lies.some(
      (lie) =>
        !lie.discovered &&
        lie.speaker === speaker &&
        lie.listener === listener &&
        lie.factId === factId,
    );
    if (known) continue;
    added.push({ speaker, listener, factId, time: world.time, saidEventId, discovered: false });
  }
  return added.length === 0 ? world : { ...world, lies: [...world.lies, ...added] };
}

/**
 * Called when `actor` has just learned `learned`: every lie told to them that `learned` contradicts is now found out.
 * Each is marked discovered and, when the listener is a villager, their trust in the liar drops by the `lied` rule.
 * Lies are checked in the order they were told. Time O(X + C) for X lies and C contradicted facts each.
 */
export function discoverLies(world: WorldState, actor: ActorId, learned: FactId): WorldState {
  let found = false;
  const lies = world.lies.map((lie) => {
    if (lie.discovered || lie.listener !== actor) return lie;
    if (!world.facts[lie.factId]?.contradicts?.includes(learned)) return lie;
    found = true;
    return { ...lie, discovered: true };
  });
  if (!found) return world;
  let next: WorldState = { ...world, lies };
  for (const [index, lie] of lies.entries()) {
    const before = world.lies[index];
    if (!lie.discovered || before?.discovered !== false) continue;
    if (actor !== PLAYER && lie.speaker !== actor) {
      next = applyRelationshipRule(next, actor, lie.speaker, "lied");
    }
  }
  return next;
}

/** The lies told to `listener` that they have not found out about, in the order told. O(X). */
export function undiscoveredLiesTo(world: Pick<WorldState, "lies">, listener: ActorId): Lie[] {
  return world.lies.filter((lie) => lie.listener === listener && !lie.discovered);
}
