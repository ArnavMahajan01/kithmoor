import { guardSecretSpeech } from "../secret-speech";
import type { NpcId, ObjectId } from "@shared/ids";
import { isWithin } from "@sim/actions/use";
import type { Action } from "@sim/actions/types";
import { appendEvent } from "@sim/event-log";
import { propertyValueFits } from "@sim/properties";
import type { WorldState } from "@sim/world";
import { MAX_PLAN_STEPS } from "@sim/actions/plan-state";
import type { Cast } from "../cast";
import { buildNameBook, mapPlan } from "../decide/map-plan";
import { precheckPlan } from "../decide/precheck";
import { resolveObject } from "../resolve-names";
import type { RefereeRequest } from "./request";
import type { PropertyChange, RefereeVerdict } from "./schema";

// Turning a verdict into changes in the world, safely. The referee can only do three things: add up to three
// ordinary steps to the villager's plan (mapped and pre-checked like any plan), change properties from the closed
// vocabulary on things the villager can reach, and say what happened. It cannot create or delete things, and it cannot
// move anyone except through those steps. Whatever it asks for beyond that is ignored and reported, never applied.

/** What the villager is told when the referee could not be asked or could not answer. */
export const CANT_MANAGE_MESSAGE = "You can't quite manage that.";

/** A property change that was not applied, and why. */
export interface IgnoredChange {
  readonly change: PropertyChange;
  readonly why: string;
}

/**
 * The ordinary steps a possible verdict adds to a plan. `before` are the steps already kept (they run first, so the
 * new ones are checked as if after them). Steps are mapped with `mapPlan` and pre-checked; the part that works is
 * returned, limited to the room left in a plan of five minus `reserved` (for a spoken line). Pure. Time O(S * cost of
 * an action).
 */
export function verdictActions(
  world: WorldState,
  npcId: NpcId,
  before: readonly Action[],
  verdict: RefereeVerdict,
  cast: Cast,
  reserved = 0,
): Action[] {
  if (!verdict.possible || verdict.steps.length === 0) return [];
  const mapped = mapPlan(verdict.steps, world, npcId, cast);
  const checked = precheckPlan(world, npcId, [...before, ...mapped.actions]);
  const room = MAX_PLAN_STEPS - reserved - before.length;
  return checked.valid
    .slice(before.length, before.length + Math.max(0, room))
    .map((action) =>
      action.type === "say"
        ? { ...action, text: guardSecretSpeech(world, npcId, action.text, cast) }
        : action,
    );
}

/**
 * Applies a verdict's effects to the world, after the villager's thought is on record:
 * - possible: a `narrated` line (if there is one), then a `property_changed` event (source `referee`) for each
 *   property change that is allowed. Allowed means the named thing exists and is held by the villager or visible where
 *   they are, the value is the right kind, and it actually changes something. The others come back as `ignored`.
 * - not possible: an `action_rejected` event with the referee's reason, which the villager remembers.
 * - `null` (the referee was not asked or did not answer): an `action_rejected` event saying they can't quite manage it.
 *
 * Never creates, deletes, or moves anything. Time O(C * (P + V log V + names)) for C changes.
 */
export function applyVerdict(
  world: WorldState,
  npcId: NpcId,
  verdict: RefereeVerdict | null,
  request: RefereeRequest,
  cast: Cast,
): { readonly world: WorldState; readonly ignored: readonly IgnoredChange[] } {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  const base = { time: world.time, actorId: npcId, locationId: npc.location } as const;

  if (verdict === null || !verdict.possible) {
    const refused = appendEvent(world, {
      type: "action_rejected",
      ...base,
      action: request.step.type,
      reason: verdict === null ? CANT_MANAGE_MESSAGE : verdict.reason,
      memorable: true,
    });
    return { world: refused, ignored: [] };
  }

  let next = world;
  if (verdict.narration !== "") {
    next = appendEvent(next, {
      type: "narrated",
      ...base,
      text: guardSecretSpeech(world, npcId, verdict.narration, cast),
    });
  }

  const book = buildNameBook(world, cast);
  const ignored: IgnoredChange[] = [];
  for (const change of verdict.propertyChanges) {
    const id: ObjectId | null = resolveObject(change.object, book.objects);
    if (id === null) {
      ignored.push({ change, why: `nothing called "${change.object}"` });
      continue;
    }
    if (!isWithin(next, npcId, id)) {
      ignored.push({ change, why: `"${change.object}" is not here or carried` });
      continue;
    }
    if (!propertyValueFits(change.property, change.value)) {
      ignored.push({ change, why: `${change.property} cannot be ${String(change.value)}` });
      continue;
    }
    const object = next.objects[id];
    if (!object) continue;
    const from = object.properties[change.property] ?? null;
    if (from === change.value) continue;
    next = {
      ...next,
      objects: {
        ...next.objects,
        [id]: { ...object, properties: { ...object.properties, [change.property]: change.value } },
      },
    };
    next = appendEvent(next, {
      type: "property_changed",
      ...base,
      objectId: id,
      property: change.property,
      from,
      to: change.value,
      source: "referee",
    });
  }
  return { world: next, ignored };
}
