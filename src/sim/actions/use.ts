import { isId, type ObjectId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { err, ok, type Result } from "@shared/result";
import { getActor, PLAYER, type ActorId } from "../actors";
import { withEnergy, withHunger } from "../npc-state";
import { visibleObjectsAt } from "../perception";
import type { WorldState } from "../world";
import { checkCanAct, emit, requireActor, startBusy, thingPhrase } from "./common";
import { objectPhrase, reject, type Rejection } from "./rejection";
import type { NewEvent } from "../events";
import type { ActionResult } from "./types";
import { matchUseRule, type UseTarget } from "./use-match";
import type { PropertyEffect, UseRule } from "./use-rules";

// Using an object, maybe on something. What happens is decided by the world's use rules (data), not by code.

/** Who or what the object is being used on. */
export type UseTargetRef =
  | { readonly kind: "place"; readonly name: string }
  | { readonly kind: "object"; readonly id: ObjectId }
  | { readonly kind: "actor"; readonly id: ActorId; readonly self: boolean };

/** A rule that fits, with what it was matched against. */
export interface MatchedUse {
  readonly rule: UseRule;
  readonly target: UseTargetRef;
}

/** True if the actor is holding the object or it is visible where they are. Time O(P + V log V). */
export function isWithin(world: WorldState, actorId: ActorId, objectId: ObjectId): boolean {
  const placement = world.placements[objectId];
  if (placement && "heldBy" in placement && placement.heldBy === actorId) return true;
  return visibleObjectsAt(world, requireActor(world, actorId).location).includes(objectId);
}

/**
 * Can the actor use this, on that target, and what would happen? The object must be held or visible here. The
 * target is, in order of what is given: nothing (the place the actor is in, matched on its tags, so "water" or
 * "work"), another object that is held or here, the actor themselves, or someone else who is here. Refuses with
 * `nothing_happens` if no rule fits. Time O(P + V log V + R * (T + P)).
 */
export function checkUse(
  world: WorldState,
  actorId: ActorId,
  objectId: ObjectId,
  targetId?: ObjectId | ActorId,
): Result<MatchedUse, Rejection> {
  const actor = requireActor(world, actorId);
  const busy = checkCanAct(world, actor);
  if (busy) return err(busy);

  const object = world.objects[objectId];
  if (!object || !isWithin(world, actorId, objectId)) {
    return err(reject("not_here", { thing: thingPhrase(world, objectId) }));
  }

  let target: UseTargetRef;
  let subject: UseTarget;
  if (targetId === undefined) {
    const place = world.graph.locations[actor.location];
    target = { kind: "place", name: place?.name ?? "this place" };
    subject = { tags: place?.tags ?? [], properties: {}, changeable: false };
  } else if (isId("obj", targetId)) {
    const targetObject = world.objects[targetId];
    if (!targetObject || !isWithin(world, actorId, targetId)) {
      return err(reject("not_here", { thing: thingPhrase(world, targetId) }));
    }
    target = { kind: "object", id: targetId };
    subject = { tags: targetObject.tags, properties: targetObject.properties, changeable: true };
  } else {
    const other = getActor(world, targetId);
    if (!other || other.location !== actor.location) {
      return err(reject("not_present", { who: "that person" }));
    }
    const self = targetId === actorId;
    target = { kind: "actor", id: targetId, self };
    subject = { tags: self ? ["person", "self"] : ["person"], properties: {}, changeable: false };
  }

  const rule = matchUseRule(world.useRules, object, subject);
  if (!rule) return err(reject("nothing_happens", {}));
  return ok({ rule, target });
}

/** The words for {target} in a rule's message. */
function targetPhrase(world: WorldState, target: UseTargetRef): string {
  if (target.kind === "place") return target.name;
  if (target.kind === "object") return thingPhrase(world, target.id);
  return target.self ? "yourself" : "that person";
}

/** Objects an effect lands on, in id order. */
function effectObjects(
  world: WorldState,
  effect: PropertyEffect,
  actorLocation: string,
  objectId: ObjectId,
  target: UseTargetRef,
): ObjectId[] {
  if (effect.on === "object") return [objectId];
  if (effect.on === "target") return target.kind === "object" ? [target.id] : [];
  // "here": everything lying at the user's place that has this property set to something else.
  return sortedKeys(world.placements).filter((id) => {
    const placement = world.placements[id];
    const current = world.objects[id]?.properties[effect.set];
    return (
      placement !== undefined &&
      "at" in placement &&
      placement.at === actorLocation &&
      current !== undefined &&
      current !== effect.value
    );
  });
}

/**
 * Uses the object. In order: a `used` event with the rule's message; one `property_changed` for each property
 * that actually changed; a `consumed` event if the rule uses the object up (it leaves the world); then the user's
 * needs change (villagers only) and they are busy for the rule's minutes. Returns the rejection, with the world
 * untouched, if it can't be done.
 */
export function execUse(
  world: WorldState,
  actorId: ActorId,
  objectId: ObjectId,
  targetId?: ObjectId | ActorId,
): ActionResult {
  const check = checkUse(world, actorId, objectId, targetId);
  if (!check.ok) return check;
  const { rule, target } = check.value;

  const actor = requireActor(world, actorId);
  const where = actor.location;
  const objectName = world.objects[objectId]?.name ?? "that";
  const message = rule.message
    .replaceAll("{object}", objectPhrase(objectName))
    .replaceAll("{target}", targetPhrase(world, target));

  const base = { time: world.time, actorId, locationId: where } as const;
  const events: NewEvent[] = [
    { type: "used", ...base, objectId, targetId: targetId ?? null, result: message },
  ];

  let next = world;
  for (const effect of rule.effects) {
    for (const id of effectObjects(next, effect, where, objectId, target)) {
      const object = next.objects[id];
      if (!object) continue;
      const from = object.properties[effect.set] ?? null;
      if (from === effect.value) continue;
      next = {
        ...next,
        objects: {
          ...next.objects,
          [id]: { ...object, properties: { ...object.properties, [effect.set]: effect.value } },
        },
      };
      events.push({
        type: "property_changed",
        ...base,
        objectId: id,
        property: effect.set,
        from,
        to: effect.value,
      });
    }
  }

  if (rule.consumes) {
    next = { ...next, placements: { ...next.placements, [objectId]: { gone: true } } };
    events.push({ type: "consumed", ...base, objectId });
  }

  const npc = actorId === PLAYER ? undefined : next.npcs[actorId];
  if (rule.needs && npc) {
    let changed = npc;
    if (rule.needs.hunger) changed = withHunger(changed, changed.hunger + rule.needs.hunger);
    if (rule.needs.energy) changed = withEnergy(changed, changed.energy + rule.needs.energy);
    next = { ...next, npcs: { ...next.npcs, [actorId]: changed } };
  }

  const busy = startBusy(next, actorId, rule.minutes, `using ${objectPhrase(objectName)}`);
  return ok(emit(busy, ...events));
}
