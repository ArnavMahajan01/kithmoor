import { GenerationSchema } from "@shared/generation";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { ConversationId } from "@shared/ids";
import { ActorIdSchema } from "@sim/actors";
import { GameTimeSchema } from "@sim/clock";
import { activeConversationOf } from "@sim/conversation/session";
import { TurnSchema } from "@sim/conversation/types";
import type { WorldEvent } from "@sim/events";
import type { WorldState } from "@sim/world";

export const DialogueViewSchema = z.strictObject({
  id: idSchema("conv"),
  npcId: idSchema("npc"),
  turns: z.array(TurnSchema),
  ended: z.boolean(),
  reason: z.string().nullable(),
  pending: z.boolean(),
  partial: z.string(),
  options: z.array(z.string().max(60)).max(3),
  offer: z.strictObject({ objectId: idSchema("obj") }).nullable(),
});
export type DialogueView = z.infer<typeof DialogueViewSchema>;
export const HeardLineSchema = z.strictObject({
  generation: GenerationSchema.optional(),
  eventId: idSchema("evt"),
  speaker: ActorIdSchema,
  text: z.string(),
  time: GameTimeSchema,
  rumorId: idSchema("rumor").nullable(),
});
export const JournalRumorSchema = z.strictObject({
  id: idSchema("rumor"),
  statement: z.string(),
  source: ActorIdSchema,
  time: GameTimeSchema,
});
export type HeardLine = z.infer<typeof HeardLineSchema>;

/** Transient display state belongs to the worker; accepted conversation effects remain in the simulation. */
export function createDialogueState() {
  let id: ConversationId | null = null;
  let heard: HeardLine[] = [];
  let playerLocation: string | null = null;
  const state = {
    pending: false,
    partial: "",
    options: [] as string[],
    observe(world: WorldState, events: readonly WorldEvent[]) {
      playerLocation ??= world.player.location;
      for (const event of events) {
        if (event.type === "arrived" && event.actorId === "player")
          playerLocation = event.locationId;
        if (event.type === "conversation_started" && event.participants.includes("player")) {
          id = event.conversationId;
          state.options = [];
          state.partial = "";
        }
        if (
          event.type === "said" &&
          event.actorId !== "player" &&
          event.locationId === playerLocation
        ) {
          heard = [
            ...heard,
            {
              ...(event.generation ? { generation: event.generation } : {}),
              eventId: event.id,
              speaker: event.actorId,
              text: event.text,
              time: event.time,
              rumorId: null,
            },
          ].slice(-20);
        }
        if (
          event.type === "claim_checked" &&
          event.rumorId &&
          world.journal.rumors.some((entry) => entry.rumorId === event.rumorId)
        ) {
          heard = heard.map((line) =>
            line.eventId === event.saidEventId ? { ...line, rumorId: event.rumorId } : line,
          );
        }
      }
    },
    snapshot(world: WorldState) {
      const active = activeConversationOf(world, "player");
      if (active) id = active.id;
      const session = id ? world.conversations[id] : undefined;
      const npcId = session?.participants.find((actor) => actor !== "player");
      const turns =
        session?.status === "active"
          ? session.turns
          : world.events.flatMap((event) =>
              event.type === "said" && event.conversationId === id
                ? [
                    {
                      ...(event.generation ? { generation: event.generation } : {}),
                      speaker: event.actorId,
                      text: event.text,
                      time: event.time,
                      eventId: event.id,
                    },
                  ]
                : [],
            );
      const dialogue: DialogueView | null =
        session && npcId
          ? {
              id: session.id,
              npcId,
              turns,
              ended: session.status === "ended" || !!session.pendingOffer?.endsConversation,
              reason: session.endReason ?? null,
              pending: state.pending,
              partial: state.partial,
              options: state.options,
              offer:
                session.status === "active" && session.pendingOffer
                  ? { objectId: session.pendingOffer.objectId }
                  : null,
            }
          : null;
      return {
        dialogue,
        overheard: heard,
        journalRumors: world.journal.rumors.flatMap((entry) => {
          const rumor = world.rumors.find((value) => value.id === entry.rumorId);
          return rumor
            ? [{ id: rumor.id, statement: rumor.statement, source: entry.source, time: entry.time }]
            : [];
        }),
      };
    },
  };
  return state;
}
