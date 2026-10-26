import type { ObjectId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { PLAYER, isBusy } from "../actors";
import { activeConversationOf } from "../conversation/session";
import { toTotalMinutes, timeOfDay, type GameTime } from "../clock";
import { emit, updateActor } from "../actions/common";
import type { WorldState } from "../world";
/** Night is the existing clock phase, including the small hours before dawn. */
export function isSleepTime(time: GameTime): boolean {
  return timeOfDay(time) === "night";
}
/** Validate and start a bed rest. The ordinary scheduler completes the busy interval at06:00. Pure, O(1). */
export function beginPlayerSleep(
  world: WorldState,
  objectId: ObjectId,
): Result<{ world: WorldState; until: GameTime }, string> {
  const bed = world.objects[objectId],
    placement = world.placements[objectId];
  if (world.outcome !== null) return err("This investigation has ended.");
  if (!bed?.tags.includes("bed")) return err("Choose a bed to sleep in.");
  if (!placement || !("at" in placement) || placement.at !== world.player.location)
    return err("Stand by the inn bed to rest.");
  if (!isSleepTime(world.time)) return err("You can sleep here at night.");
  if (
    isBusy(world.player, world.time) ||
    world.player.pending ||
    activeConversationOf(world, PLAYER)
  )
    return err("Finish what you are doing before going to bed.");
  const until = { day: world.time.day + (world.time.minute >= 360 ? 1 : 0), minute: 360 },
    minutes = toTotalMinutes(until) - toTotalMinutes(world.time);
  const resting = updateActor(world, PLAYER, {
    activity: "sleeping",
    busyUntil: until,
    pending: null,
  });
  const used = emit(
    resting,
    {
      type: "used",
      time: world.time,
      actorId: PLAYER,
      locationId: world.player.location,
      objectId,
      targetId: PLAYER,
      result: "You settle down at the inn until morning.",
    },
    {
      type: "waited",
      time: world.time,
      actorId: PLAYER,
      locationId: world.player.location,
      minutes,
      activity: "sleeping",
    },
  );
  return ok({ world: used.world, until });
}
