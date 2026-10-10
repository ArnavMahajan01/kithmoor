import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { ActorIdSchema } from "./actors";
import { GameTimeSchema } from "./clock";
import { LocationIdSchema } from "./locations";
import { ObjectIdSchema } from "./objects";
import { PlacementSchema } from "./placement";
import { PropertyNameSchema } from "./properties";

// Every change in the world is an event. Perception, memory, transcripts, and rendering are all derived from
// events. This file only defines their shape; nothing emits them yet.

/** Fields every event has. `locationId` is where the actor was when it happened. */
const base = {
  id: idSchema("evt"),
  time: GameTimeSchema,
  actorId: ActorIdSchema,
  locationId: LocationIdSchema,
};

const minutes = z.number().int().nonnegative();

/** A property value in an event: a flag, a number, or null when the property was not set. */
const PropertyValueSchema = z.union([z.boolean(), z.number(), z.null()]);

export const WorldEventSchema = z.discriminatedUnion("type", [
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
  /** Speech anyone at `locationId` can hear. `toId` is null when addressed to everyone present. */
  z.strictObject({
    type: z.literal("said"),
    ...base,
    text: z.string().min(1),
    toId: ActorIdSchema.nullable(),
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
  /** Only properties from the closed vocabulary can change (invariant 9). */
  z.strictObject({
    type: z.literal("property_changed"),
    ...base,
    objectId: ObjectIdSchema,
    property: PropertyNameSchema,
    from: PropertyValueSchema,
    to: PropertyValueSchema,
  }),
  /** `activity` is what the actor is doing while they wait, e.g. "fishing" or "sleeping". */
  z.strictObject({ type: z.literal("waited"), ...base, minutes, activity: z.string().min(1) }),
  z.strictObject({
    type: z.literal("action_rejected"),
    ...base,
    action: z.string().min(1),
    reason: z.string().min(1),
  }),
  /** A private thought. Nobody else perceives it. */
  z.strictObject({ type: z.literal("thought"), ...base, text: z.string().min(1) }),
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
  "waited",
  "action_rejected",
  "thought",
] as const satisfies readonly EventType[];

/** An event before the log gives it an id. Distributes over the union so each variant keeps its fields. */
export type NewEvent<E extends WorldEvent = WorldEvent> = E extends WorldEvent
  ? Omit<E, "id">
  : never;
