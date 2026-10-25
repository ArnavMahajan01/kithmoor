import type { ContentFilter, FilterObserver } from "@safety/types";
import type { Brain } from "@brain/types";
import type { ConversationId, NpcId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { PLAYER } from "@sim/actors";
import { performAction } from "@sim/actions/executor";
import { endConversation } from "@sim/conversation/session";
import { inventoryOf } from "@sim/inventory";
import type { WorldState } from "@sim/world";
import type { Cast } from "../cast";
import { runClaimChecksOn } from "../claims/extract";
import { resolveObject } from "../resolve-names";
import { applyLine, askReply } from "./turns";
import { worldRef, type WorldRef } from "../world-ref";

// A villager answering the player (spec 168). After each line the player says (`playerSay`), the villager in the
// conversation replies with `reply@2` at `player` priority, the highest: the player is the one waiting. The reply is an
// ordinary line of the conversation, so its claims are checked as usual. An offer is carried out only if the villager
// really holds the thing they name.

export interface ReplyOptions {
  readonly mildLanguage?: boolean | undefined;
  readonly moderation?: ContentFilter | undefined;
  readonly onFilterHit?: FilterObserver | undefined;
  readonly cast: Cast;
  readonly deferOffers?: boolean | undefined;
  readonly onSay?: ((text: string) => void) | undefined;
  readonly justReceived?: readonly string[] | undefined;
  readonly signal?: AbortSignal | undefined;
  /** Where problems are reported (a failed call, an offer of something they don't hold). Defaults to `conversation`. */
  readonly logger?: Logger | undefined;
}

/** What came of an offer: what was given, or why nothing was. */
export type OfferOutcome =
  | { readonly kind: "none" }
  | { readonly kind: "pending"; readonly objectId: string }
  | { readonly kind: "given"; readonly objectId: string }
  | { readonly kind: "not_held"; readonly name: string }
  | { readonly kind: "refused"; readonly reason: string };

/**
 * The villager hands the player the thing they named, if they hold it: the name is matched against what they carry
 * (`resolveObject`), and the `give` goes through `performAction` like any other, so the world's rules still apply.
 * Done straight away rather than queued, because a villager in a conversation runs no plan. O(I + cost of the action).
 */
export function carryOutOffer(
  world: WorldState,
  npcId: NpcId,
  name: string,
): { world: WorldState; outcome: OfferOutcome } {
  const carried = inventoryOf(world, npcId).map((id) => ({
    id,
    name: world.objects[id]?.name ?? "",
    aliases: world.objects[id]?.aliases,
  }));
  const objectId = resolveObject(name, carried);
  if (objectId === null) return { world, outcome: { kind: "not_held", name } };
  const given = performAction(world, npcId, { type: "give", objectId, to: PLAYER });
  if (given.rejection) {
    return { world: given.world, outcome: { kind: "refused", reason: given.rejection.message } };
  }
  return { world: given.world, outcome: { kind: "given", objectId } };
}

/**
 * The villager in the player's conversation replies to what the player just said (spec 168): `reply@2` at `player`
 * priority; any `offer` is carried out (`carryOutOffer`), then the line is said into the conversation with the
 * villager's thought. If the villager chose to end it, or it reached its line limit, the conversation's claims are checked
 * (`runClaimChecks`, so the memories can mention them) and it ends; otherwise claim checks are left to the background
 * work, as for any speech. A failed call ends the conversation with `no_reply`. Never throws because of a model failure.
 * Returns the new world and what came of the offer. Time O(cost of a turn) plus the model call.
 */
export async function replyToPlayer(
  world: WorldState,
  conversationId: ConversationId,
  brain: Brain,
  options: ReplyOptions,
): Promise<{ world: WorldState; offer: OfferOutcome }> {
  const ref = worldRef(world);
  const offer = await replyToPlayerOn(ref, conversationId, brain, options);
  return { world: ref.get(), offer };
}

/**
 * `replyToPlayer` on the live world (spec 201): the reply is asked for from the world as it was, and the offer and
 * the line go into the world as it is when it comes back. If the conversation ended meanwhile, nothing is said.
 * Returns what came of the offer. Same cost as `replyToPlayer`.
 */
export async function replyToPlayerOn(
  ref: WorldRef,
  conversationId: ConversationId,
  brain: Brain,
  options: ReplyOptions,
): Promise<OfferOutcome> {
  const logger = options.logger ?? createLogger("conversation");
  const world = ref.get();
  const conversation = world.conversations[conversationId];
  const npcId = conversation?.participants.find((id): id is NpcId => id !== PLAYER);
  if (conversation?.status !== "active" || !conversation.participants.includes(PLAYER) || !npcId) {
    return { kind: "none" };
  }

  const answer = await askReply(world, conversation, npcId, brain, options);
  if (ref.get().conversations[conversationId]?.status !== "active") return { kind: "none" };
  if (!answer.ok) {
    logger.warn(
      `${conversationId}: ${npcId} could not reply (${answer.error.kind}): ${answer.error.message}`,
    );
    ref.set(endConversation(ref.get(), conversationId, "no_reply"));
    return { kind: "none" };
  }

  // The offer is handed over before the line is said: saying something keeps the villager busy for a minute, and
  // handing something over while busy would be refused.
  let current = ref.get();
  let offer: OfferOutcome = { kind: "none" };
  const named = answer.value.offer ?? null;
  let offeredId: import("@shared/ids").ObjectId | null = null;
  if (named !== null && options.deferOffers) {
    offeredId = resolveObject(
      named,
      inventoryOf(current, npcId).map((id) => ({
        id,
        name: current.objects[id]?.name ?? "",
        aliases: current.objects[id]?.aliases,
      })),
    );
    if (offeredId) offer = { kind: "pending", objectId: offeredId };
  }
  if (named !== null && !options.deferOffers) {
    const carried = carryOutOffer(current, npcId, named);
    current = carried.world;
    offer = carried.outcome;
    if (offer.kind !== "given")
      logger.warn(`${npcId} offered "${named}" but nothing was given (${offer.kind})`);
  }
  const applied = applyLine(current, conversationId, npcId, answer.value);
  const latest = applied.world.conversations[conversationId];
  ref.set(
    offeredId && latest
      ? {
          ...applied.world,
          conversations: {
            ...applied.world.conversations,
            [conversationId]: {
              ...latest,
              pendingOffer: { npcId, objectId: offeredId, endsConversation: applied.end !== null },
            },
          },
        }
      : applied.world,
  );
  if (applied.end !== null && !offeredId) {
    await runClaimChecksOn(ref, brain, {
      cast: options.cast,
      signal: options.signal,
      logger,
    });
    ref.set(endConversation(ref.get(), conversationId, applied.end));
  }
  return offer;
}
