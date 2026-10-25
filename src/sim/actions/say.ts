import type { Generation } from "@shared/generation";
import type { ConversationId } from "@shared/ids";
import { err, ok } from "@shared/result";
import type { ActorId } from "../actors";
import type { WorldState } from "../world";
import { ACTION_MINUTES, checkCanAct, clipText, emit, requireActor, startBusy } from "./common";
import { reject } from "./rejection";
import type { ActionResult } from "./types";

/** Longest line of speech; anything longer is cut. */
export const SAY_MAX_CHARS = 280;

/**
 * Speaks out loud. Everyone at the actor's location hears it on their next look; `to` says who it is for, and
 * leaving it out addresses everyone. Speech has no preconditions: nobody can stop an actor talking, so there is
 * no check function. The line is trimmed and cut to `SAY_MAX_CHARS`. A line that is blank after trimming is the
 * only refusal. No filtering happens here (that is the safety phase).
 *
 * `conversationId` marks a line said inside a conversation (sim/conversation/session.ts).
 *
 * An actor who is not busy is busy for a minute while they talk. One who is already busy (say, walking) talks
 * without changing what they are doing, so speaking can never undo a walk in progress.
 */
export function execSay(
  world: WorldState,
  actorId: ActorId,
  text: string,
  to?: ActorId,
  conversationId?: ConversationId,
  generation?: Generation,
): ActionResult {
  const line = clipText(text, SAY_MAX_CHARS);
  if (line === "") return err(reject("nothing_happens", {}));

  const actor = requireActor(world, actorId);
  const free = checkCanAct(world, actor) === undefined;
  const talking = free ? startBusy(world, actorId, ACTION_MINUTES.say, "talking") : world;
  return ok(
    emit(talking, {
      type: "said",
      ...(generation ? { generation } : {}),
      time: world.time,
      actorId,
      locationId: actor.location,
      text: line,
      toId: to ?? null,
      ...(conversationId === undefined ? {} : { conversationId }),
    }),
  );
}
