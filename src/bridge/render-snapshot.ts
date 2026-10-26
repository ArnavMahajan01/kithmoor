import { buildEndingView, EndingViewSchema } from "./ending-view";
import { DialogueViewSchema, HeardLineSchema, JournalRumorSchema } from "./dialogue-state";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { ObjectId } from "@shared/ids";
import { compareStrings, sortedKeys } from "@shared/records";
import type { ActorState } from "@sim/actors";
import { GameTimeSchema } from "@sim/clock";
import { activeConversationOf } from "@sim/conversation/session";
import { inventoryOf } from "@sim/inventory";
import { LocationIdSchema } from "@sim/locations";
import { OUTCOMES } from "@sim/mystery/types";
import { ObjectIdSchema } from "@sim/objects";
import { visibleObjectsAt } from "@sim/perception";
import { PlacementSchema } from "@sim/placement";
import type { PropertyName } from "@sim/properties";
import type { WorldState } from "@sim/world";

// What the worker sends for drawing (spec 203): where everyone is and what they are doing, who is thinking, the
// things anyone could see and how they look, and the player. Only what rendering needs, so it stays small (a few KB
// for the starter village) and can go out four times a second. Memories, knowledge, relationships and secrets never
// go in it; the Mind Inspector asks for those one villager at a time (`inspectNpc`, npc-mind.ts).

/** Properties that change how a thing looks. The rest (value, edible, heavy…) matter to the rules, not the picture. */
export const VISUAL_PROPERTIES = [
  "open",
  "lit",
  "wet",
  "broken",
  "dirty",
] as const satisfies readonly PropertyName[];

const VisualPropertiesSchema = z.partialRecord(z.enum(VISUAL_PROPERTIES), z.boolean());

/** A walk in progress: from where, to where, and the game time it ends. Null when the actor is standing still. */
const WalkSchema = z
  .strictObject({
    from: LocationIdSchema,
    to: LocationIdSchema,
    arrivesAt: GameTimeSchema,
    startedMinute: z.number().nonnegative().optional(),
  })
  .nullable();

export const RenderActorSchema = z.strictObject({
  id: idSchema("npc"),
  location: LocationIdSchema,
  activity: z.string(),
  walking: WalkSchema,
  /** Waiting on a model call: the game shows a `…` bubble. */
  thinking: z.boolean(),
  /** In a conversation. */
  talking: z.boolean(),
});
export type RenderActor = z.infer<typeof RenderActorSchema>;

export const RenderObjectSchema = z.strictObject({
  id: ObjectIdSchema,
  /** On the ground at a place, or inside an open container there. */
  placement: PlacementSchema,
  properties: VisualPropertiesSchema,
});
export type RenderObject = z.infer<typeof RenderObjectSchema>;

export const RenderPlayerSchema = z.strictObject({
  location: LocationIdSchema,
  activity: z.string(),
  walking: WalkSchema,
  /** What the player carries, by id, sorted. */
  inventory: z.array(ObjectIdSchema),
  /** The conversation the player is in, or null. */
  conversationId: idSchema("conv").nullable(),
});
export type RenderPlayer = z.infer<typeof RenderPlayerSchema>;

export const RenderSnapshotSchema = z.strictObject({
  ending: EndingViewSchema.nullable().optional(),
  journalCounts: z
    .strictObject({ clues: z.number().int().nonnegative(), rumors: z.number().int().nonnegative() })
    .optional(),
  dialogue: DialogueViewSchema.nullable().optional(),
  overheard: z.array(HeardLineSchema).max(20).optional(),
  journalRumors: z.array(JournalRumorSchema).optional(),
  time: GameTimeSchema,
  /** Chosen speed remains distinct from the actual interpolated speed during adaptive slow time. */
  requestedSpeed: z.number().positive().optional(),
  adaptiveTimeScale: z.number().min(0.5).max(1).optional(),
  /** Effective game minutes per real second. */
  speed: z.number().positive(),
  paused: z.boolean(),
  /** Every villager, by id. */
  actors: z.array(RenderActorSchema),
  /** Everything anyone could see, by id. Hidden things, things in closed containers and carried things are left out. */
  objects: z.array(RenderObjectSchema),
  /** First non-hidden directly held item per actor, sorted by id. Separate from ground objects. */
  heldObjects: z.array(RenderObjectSchema).optional(),
  player: RenderPlayerSchema,
  /** How the run ended, or null while it goes on. */
  outcome: z.enum(OUTCOMES).nullable(),
});
export type RenderSnapshot = z.infer<typeof RenderSnapshotSchema>;

/** The loop settings that go into a snapshot beside the world. */
export interface LoopState {
  readonly requestedSpeed?: number | undefined;
  readonly adaptiveTimeScale?: number | undefined;
  readonly speed: number;
  readonly paused: boolean;
}

function walkOf(actor: ActorState): z.infer<typeof WalkSchema> {
  if (actor.pending?.type !== "move_to" || actor.busyUntil === null) return null;
  return { from: actor.pending.from, to: actor.pending.to, arrivesAt: actor.busyUntil };
}

/**
 * Builds the snapshot from the world (spec 203). Objects are the ones `visibleObjectsAt` finds at each place, so the
 * game shows exactly what someone standing there could see.
 * Time O(L (P + V log V) + N log N) for L places, P placements, V visible things per place and N villagers.
 */
export function buildRenderSnapshot(world: WorldState, loop: LoopState): RenderSnapshot {
  const actors: RenderActor[] = [];
  for (const id of sortedKeys(world.npcs)) {
    const npc = world.npcs[id];
    if (!npc || npc.offMap) continue;
    actors.push({
      id,
      location: npc.location,
      activity: npc.activity,
      walking: walkOf(npc),
      thinking: npc.thinking,
      talking: npc.inConversation !== null,
    });
  }

  const visible: ObjectId[] = [];
  for (const locationId of sortedKeys(world.graph.locations)) {
    visible.push(...visibleObjectsAt(world, locationId));
  }
  visible.sort(compareStrings);
  const objects: RenderObject[] = [];
  for (const id of visible) {
    const object = world.objects[id];
    const placement = world.placements[id];
    if (!object || !placement) continue;
    const properties: Partial<Record<(typeof VISUAL_PROPERTIES)[number], boolean>> = {};
    for (const name of VISUAL_PROPERTIES) {
      const value = object.properties[name];
      if (typeof value === "boolean") properties[name] = value;
    }
    objects.push({ id, placement, properties });
  }

  const heldObjects: RenderObject[] = [];
  const shownHolders = new Set<string>();
  for (const id of sortedKeys(world.placements)) {
    const placement = world.placements[id];
    const object = world.objects[id];
    if (
      !placement ||
      !("heldBy" in placement) ||
      !object ||
      object.properties.hidden === true ||
      (placement.heldBy !== "player" && world.npcs[placement.heldBy]?.offMap) ||
      shownHolders.has(placement.heldBy)
    )
      continue;
    shownHolders.add(placement.heldBy);
    const properties: RenderObject["properties"] = {};
    for (const name of VISUAL_PROPERTIES) {
      const value = object.properties[name];
      if (typeof value === "boolean") properties[name] = value;
    }
    heldObjects.push({ id, placement, properties });
  }
  return {
    ending: buildEndingView(world),
    journalCounts: {
      clues: world.journal.clues.reduce(
        (count, clue) =>
          count +
          (world.facts[clue.factId]?.truth && world.knowledge.player?.[clue.factId] ? 1 : 0),
        0,
      ),
      rumors: world.journal.rumors.length,
    },
    time: world.time,
    speed: loop.speed,
    ...(loop.requestedSpeed !== undefined ? { requestedSpeed: loop.requestedSpeed } : {}),
    ...(loop.adaptiveTimeScale !== undefined ? { adaptiveTimeScale: loop.adaptiveTimeScale } : {}),
    paused: loop.paused,
    actors,
    objects,
    heldObjects,
    player: {
      location: world.player.location,
      activity: world.player.activity,
      walking: walkOf(world.player),
      inventory: [...inventoryOf(world, "player")].sort(compareStrings),
      conversationId: activeConversationOf(world, "player")?.id ?? null,
    },
    outcome: world.outcome,
  };
}
