import { FilterCategorySchema, FilterDirectionSchema } from "@shared/filter-counts";
import { GenerationSchema } from "@shared/generation";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { ActorIdSchema } from "./actors";
import { GameTimeSchema } from "./clock";
import { EndReasonSchema } from "./conversation/types";
import { ClaimCategorySchema, ClaimCountsSchema } from "./knowledge/claim-category";
import { LocationIdSchema } from "./locations";
import { ObjectIdSchema } from "./objects";
import { PlacementSchema } from "./placement";
import { PropertyNameSchema } from "./properties";

// Every change in the world is an event. Perception, memory, transcripts, and rendering are all derived from
// events. This file only defines their shape; the actions and the minds emit them.

/** Fields every event has. `locationId` is where the actor was when it happened. */
const base = {
  id: idSchema("evt"),
  time: GameTimeSchema,
  actorId: ActorIdSchema,
  locationId: LocationIdSchema,
};

const minutes = z.number().int().nonnegative();

/**
 * One step of a decision's plan, as it turned out: `text` says what was asked in words, `ok` whether the world can do
 * it, and `reason` why not when it can't. Kept in the thought event so the transcript can show what happened.
 */
export const PlanStepReportSchema = z.strictObject({
  text: z.string().min(1),
  ok: z.boolean(),
  reason: z.string().min(1).optional(),
});

export type PlanStepReport = z.infer<typeof PlanStepReportSchema>;

/** A property value in an event: a flag, a number, or null when the property was not set. */
const PropertyValueSchema = z.union([z.boolean(), z.number(), z.null()]);

export const WorldEventSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("filter_blocked"),
    ...base,
    direction: FilterDirectionSchema,
    category: FilterCategorySchema,
  }),
  /** The actor set off for `to`; `locationId` is where they left from. */
  z.strictObject({ type: z.literal("moved"), ...base, to: LocationIdSchema, minutes }),
  /** The actor reached their destination; `locationId` is where they now are. */
  z.strictObject({ type: z.literal("arrived"), ...base, from: LocationIdSchema }),
  z.strictObject({
    type: z.literal("picked_up"),
    ...base,
    objectId: ObjectIdSchema,
    from: PlacementSchema,
  }),
  /** `to` is where it ended up: on the ground at this place, or inside a container. */
  z.strictObject({
    type: z.literal("dropped"),
    ...base,
    objectId: ObjectIdSchema,
    to: PlacementSchema,
  }),
  z.strictObject({
    type: z.literal("gave"),
    ...base,
    objectId: ObjectIdSchema,
    recipientId: ActorIdSchema,
  }),
  /**
   * Speech anyone at `locationId` can hear. `toId` is null when addressed to everyone present. `conversationId` is set
   * for a line said inside a conversation (not for the line that started one).
   */
  z.strictObject({
    type: z.literal("said"),
    generation: GenerationSchema.optional(),
    ...base,
    text: z.string().min(1),
    toId: ActorIdSchema.nullable(),
    conversationId: idSchema("conv").optional(),
  }),
  /** `result` is what the use did, in the user's words (\"You light the lantern.\"). */
  z.strictObject({
    type: z.literal("used"),
    ...base,
    objectId: ObjectIdSchema,
    targetId: z.union([ObjectIdSchema, ActorIdSchema]).nullable(),
    result: z.string().min(1),
  }),
  /** The object was used up and is no longer anywhere in the world. */
  z.strictObject({ type: z.literal("consumed"), ...base, objectId: ObjectIdSchema }),
  /**
   * Only properties from the closed vocabulary can change (invariant 9). `source` says what changed it: a use rule
   * (`rule`, which is what no `source` means) or the referee's judgement (`referee`).
   */
  z.strictObject({
    type: z.literal("property_changed"),
    ...base,
    objectId: ObjectIdSchema,
    property: PropertyNameSchema,
    from: PropertyValueSchema,
    to: PropertyValueSchema,
    source: z.enum(["rule", "referee"]).optional(),
  }),
  /** The referee's one-sentence telling of what happened, for anyone at `locationId`. Not a villager's own words. */
  z.strictObject({ type: z.literal("narrated"), ...base, text: z.string().min(1) }),
  /** `activity` is what the actor is doing while they wait, e.g. "fishing" or "sleeping". */
  z.strictObject({ type: z.literal("waited"), ...base, minutes, activity: z.string().min(1) }),
  /**
   * The world (or the referee) said no. `memorable` marks it as something the villager should remember having tried
   * ("I tried to X but Y"): the memory phase turns every event with it set into an observation. Every refusal sets it.
   */
  z.strictObject({
    type: z.literal("action_rejected"),
    ...base,
    action: z.string().min(1),
    reason: z.string().min(1),
    memorable: z.boolean().optional(),
  }),
  /**
   * A private thought. Nobody else perceives it. A decision also records the intent it set and how each planned step
   * fared; a fallback after a failed model call has neither.
   */
  z.strictObject({
    type: z.literal("thought"),
    ...base,
    text: z.string().min(1),
    intent: z.string().min(1).optional(),
    steps: z.array(PlanStepReportSchema).optional(),
  }),
  /** A model call for this villager has gone out. */
  z.strictObject({ type: z.literal("think_started"), ...base }),
  /** The model call came back (`ok`) or failed, so the villager had to fall back. */
  z.strictObject({ type: z.literal("think_finished"), ...base, ok: z.boolean() }),
  /**
   * The player accused a villager (spec 164), naming the facts they rest it on, and how code judged it against the
   * mystery's solution (spec 181).
   */
  z.strictObject({
    type: z.literal("accused"),
    ...base,
    npcId: idSchema("npc"),
    factIds: z.array(idSchema("fact")),
    /** How it was judged (spec 181); absent when there was no mystery to judge it against. */
    result: z.enum(["solved", "suspected", "wrong"]).optional(),
  }),
  /**
   * Something that happens at a place without any villager doing it (spec 177): a timeline event from the mystery seed
   * (someone from outside the village arriving or speaking, something changing) or a director's nudge (spec 180).
   * Everyone there sees it. `actorId` is always left out: nobody in the village did it (the field exists, optional,
   * only so code that reads any event's actor sees "nobody" rather than a missing field).
   */
  z.strictObject({
    type: z.literal("scene"),
    id: base.id,
    time: base.time,
    actorId: z.undefined().optional(),
    locationId: base.locationId,
    kind: z.enum(["arrive", "say", "reveal"]),
    text: z.string().min(1),
    /** Who speaks, for `say`: someone from outside the village, named in the seed. */
    speaker: z.string().min(1).optional(),
    source: z.enum(["timeline", "director"]),
  }),
  /** A conversation began (spec 156). `actorId` is whoever started it; `participants` everyone in it. */
  z.strictObject({
    type: z.literal("conversation_started"),
    ...base,
    conversationId: idSchema("conv"),
    participants: z.array(ActorIdSchema).min(2),
  }),
  /**
   * A conversation ended (spec 159), with what its memories need (spec 160): who was in it, how many lines, the `said`
   * events of its lines, up to two of the player's lines, and how its checked claims turned out. `actorId` is its first
   * participant. Memories are made from this event, once per participant.
   */
  z.strictObject({
    type: z.literal("conversation_ended"),
    ...base,
    conversationId: idSchema("conv"),
    participants: z.array(ActorIdSchema).min(2),
    reason: EndReasonSchema,
    lineCount: z.number().int().nonnegative(),
    lineEventIds: z.array(idSchema("evt")),
    playerLines: z.array(z.string().min(1)),
    claims: ClaimCountsSchema,
  }),
  /**
   * One claim in a line of speech, checked against what the speaker holds (sim/knowledge/claims.ts). `actorId` is the
   * speaker and `saidEventId` the speech. `factId` is the fact it matched (null when none did) and `rumorId` the rumor
   * it started or extended (only for hallucinated, mistaken, and unverified claims). Game bookkeeping: nobody perceives it.
   */
  z.strictObject({
    type: z.literal("claim_checked"),
    ...base,
    saidEventId: idSchema("evt"),
    category: ClaimCategorySchema,
    factId: idSchema("fact").nullable(),
    rumorId: idSchema("rumor").nullable(),
    statement: z.string().min(1),
  }),
]);

export type WorldEvent = z.infer<typeof WorldEventSchema>;
export type EventType = WorldEvent["type"];

/** Every event type, in the order the spec lists them. */
export const EVENT_TYPES = [
  "moved",
  "arrived",
  "picked_up",
  "dropped",
  "gave",
  "said",
  "used",
  "consumed",
  "property_changed",
  "narrated",
  "waited",
  "action_rejected",
  "thought",
  "think_started",
  "think_finished",
  "claim_checked",
  "conversation_started",
  "conversation_ended",
  "accused",
  "scene",
  "filter_blocked",
] as const satisfies readonly EventType[];

/** An event before the log gives it an id. Distributes over the union so each variant keeps its fields. */
export type NewEvent<E extends WorldEvent = WorldEvent> = E extends WorldEvent
  ? Omit<E, "id">
  : never;
