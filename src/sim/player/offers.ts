import type { ConversationId } from "@shared/ids";
import { performAction, type PerformOutcome } from "../actions/executor";
import { updateActor } from "../actions/common";
import { endConversation } from "../conversation/session";
import type { WorldState } from "../world";

/** Accept only a recorded offer; the ordinary give rechecks ownership, location and capacity. */
export function resolvePlayerOffer(
  world: WorldState,
  id: ConversationId,
  accept: boolean,
): PerformOutcome {
  const session = world.conversations[id];
  const offer = session?.pendingOffer;
  if (!session || session.status !== "active" || !session.participants.includes("player") || !offer)
    return { world, events: [], rejection: null };
  let next = world;
  if (accept) {
    const npc = world.npcs[offer.npcId];
    // Finishing a spoken line does not prevent accepting the offer in that line.
    const ready =
      npc?.activity === "talking" && npc.pending === null
        ? updateActor(world, offer.npcId, { busyUntil: null, activity: "idle" })
        : world;
    const given = performAction(ready, offer.npcId, {
      type: "give",
      objectId: offer.objectId,
      to: "player",
    });
    if (given.rejection) return { ...given, world };
    next = given.world;
  }
  const cleared = { ...session };
  delete cleared.pendingOffer;
  next = { ...next, conversations: { ...next.conversations, [id]: cleared } };
  if (offer.endsConversation) next = endConversation(next, id, "finished");
  return { world: next, events: next.events.slice(world.events.length), rejection: null };
}
