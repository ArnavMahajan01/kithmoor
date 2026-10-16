import type { NpcId } from "@shared/ids";
import { PLAYER } from "../actors";
import type { WorldEvent } from "../events";
import { isMysteryObject } from "../objects";
import type { WorldState } from "../world";
import { IMPORTANCE_MAX, IMPORTANCE_MIN } from "./types";

// A cheap first guess at how much an event matters to a villager who saw it, with no model call. Observations keep
// this score; only conversations and reflections are scored again by the model (minds/memory/importance.ts).

export const IMPORTANCE_HEURISTIC = {
  base: 2,
  /** The player is involved: the newcomer is news. */
  player: 3,
  /** A mystery object is involved. */
  mystery: 3,
  /** Someone spoke to this villager directly. */
  spokenTo: 2,
  /** This villager gave or was given something. */
  gift: 2,
  /** Something from outside the village happened here (a mystery's timeline or the director, spec 177). */
  scene: 4,
  /** An accusation is always news to everyone who saw it (spec 182): this is its importance, not an addition. */
  accusation: 9,
  /** Something was refused. */
  rejection: 1,
} as const;

/** Who and what an event is about: its actor and every actor or object it names, sorted, each once. O(1). */
export function eventSubjects(event: WorldEvent): string[] {
  const subjects = new Set<string>(event.actorId === undefined ? [] : [event.actorId]);
  switch (event.type) {
    case "picked_up":
      subjects.add(event.objectId);
      if ("inside" in event.from) subjects.add(event.from.inside);
      break;
    case "dropped":
      subjects.add(event.objectId);
      if ("inside" in event.to) subjects.add(event.to.inside);
      break;
    case "gave":
      subjects.add(event.objectId).add(event.recipientId);
      break;
    case "said":
      if (event.toId !== null) subjects.add(event.toId);
      break;
    case "used":
      subjects.add(event.objectId);
      if (event.targetId !== null) subjects.add(event.targetId);
      break;
    case "consumed":
    case "property_changed":
      subjects.add(event.objectId);
      break;
    default:
      break;
  }
  return [...subjects].sort();
}

/**
 * How important `event` is to `npcId`, who witnessed it: 2, plus 3 if the player is involved, 3 if a mystery object is,
 * 2 if it was said to them directly, 2 for a gift they gave or got, and 1 for a refusal; kept within 1–10. O(S) for
 * S subjects of the event.
 */
export function heuristicImportance(
  event: WorldEvent,
  npcId: NpcId,
  world: Pick<WorldState, "objects">,
): number {
  const rules = IMPORTANCE_HEURISTIC;
  if (event.type === "accused") return rules.accusation;
  const subjects = eventSubjects(event);
  let score = rules.base;
  if (subjects.includes(PLAYER)) score += rules.player;
  if (subjects.some((id) => isMysteryObject(world, id))) score += rules.mystery;
  if (event.type === "said" && event.toId === npcId) score += rules.spokenTo;
  if (event.type === "gave" && (event.actorId === npcId || event.recipientId === npcId)) {
    score += rules.gift;
  }
  if (event.type === "action_rejected") score += rules.rejection;
  if (event.type === "scene") score += rules.scene;
  return Math.min(IMPORTANCE_MAX, Math.max(IMPORTANCE_MIN, score));
}
