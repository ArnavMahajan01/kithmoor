import { err, ok } from "@shared/result";
import type { ActorId } from "../actors";
import { advanceTime } from "../clock";
import type { WorldState } from "../world";
import { checkCanAct, clipText, emit, requireActor, updateActor } from "./common";
import type { ActionResult } from "./types";

/** The shortest and longest a single wait can be, in minutes. Asking for less or more is rounded to these. */
export const WAIT_MINUTES = { min: 5, max: 240 } as const;

/** Longest activity label; anything longer is cut. */
export const ACTIVITY_MAX_CHARS = 60;

/**
 * Does nothing for a while: the actor is busy for `minutes` (kept between 5 and 240) and their activity becomes
 * `activity` ("fishing", "sleeping"; "waiting" if none), shown to anyone who sees them. A `waited` event records
 * the minutes actually used and the label. The tick frees them when the time is up. Refused with `busy` if they
 * are already busy. Throws if `minutes` isn't a whole number, which would be a bug in the caller.
 */
export function execWait(
  world: WorldState,
  actorId: ActorId,
  minutes: number,
  activity?: string,
): ActionResult {
  if (!Number.isInteger(minutes))
    throw new RangeError(`Wait minutes must be whole, got ${minutes}`);
  const actor = requireActor(world, actorId);
  const busy = checkCanAct(world, actor);
  if (busy) return err(busy);

  const used = Math.min(WAIT_MINUTES.max, Math.max(WAIT_MINUTES.min, minutes));
  const label = clipText(activity ?? "", ACTIVITY_MAX_CHARS) || "waiting";
  const waiting = updateActor(world, actorId, {
    busyUntil: advanceTime(world.time, used),
    activity: label,
    pending: null,
  });
  return ok(
    emit(waiting, {
      type: "waited",
      time: world.time,
      actorId,
      locationId: actor.location,
      minutes: used,
      activity: label,
    }),
  );
}
