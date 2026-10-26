import { CastSelectionSchema } from "@shared/cast-selection";
import { WorkerPerformanceSchema } from "./worker-performance";
import { PerformancePresetSchema, PerformanceProfileSchema } from "./performance-preset";
import { BrainConfigurationSchema } from "./brain-configuration";
import { SaveSlotSchema } from "@persistence/save-slot";
import { JournalViewSchema } from "./journal-view";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { GameTimeSchema } from "@sim/clock";
import { WorldEventSchema } from "@sim/events";
import { LocationIdSchema } from "@sim/locations";
import { ObjectIdSchema } from "@sim/objects";
import { PlayerCommandSchema } from "@sim/player/commands";
import { ModelStatusSchema } from "./model-status";
import { NpcMindSchema } from "./npc-mind";
import { RenderSnapshotSchema } from "./render-snapshot";

// The messages between the main thread and the sim worker (spec 199). The worker hosts sim + minds + brain; the game
// and UI on the main thread see the village only through these. Each side parses what it receives with the schema for
// that direction, because a message is `unknown` until then. Payloads reuse the sim's own schemas (player commands,
// events), so the protocol can't drift from the sim.

/** Game minutes per real second: the default, and the fastest the loop allows. */
export const DEFAULT_SPEED = 1;
export const MAX_SPEED = 60;

/** Main thread → worker. */
export const ToWorkerSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("sleep"), objectId: ObjectIdSchema }),
  z.strictObject({ type: z.literal("setMildLanguage"), allowed: z.boolean() }),
  z.strictObject({ type: z.literal("configurePerformance"), preset: PerformancePresetSchema }),
  z.strictObject({ type: z.literal("configureBrain"), configuration: BrainConfigurationSchema }),
  /** Build the world and the brain, then answer `ready`. Sent once. */
  z.strictObject({
    type: z.literal("init"),
    cast: CastSelectionSchema.optional(),
    seed: z.number().int(),
    /** A mystery id from `MYSTERIES`, or null for the village without one. */
    mystery: z.string().min(1).nullable(),
  }),
  /** Player actions, including setPlayerLocation from real-time walking (233); carried out at the next step of the loop, in the order sent. */
  z.strictObject({ type: z.literal("command"), command: PlayerCommandSchema }),
  z.strictObject({
    type: z.literal("setSpeed"),
    minutesPerSecond: z.number().positive().max(MAX_SPEED),
  }),
  z.strictObject({ type: z.literal("pause") }),
  z.strictObject({ type: z.literal("resume") }),
  /** Send a snapshot now, outside the 4 Hz rhythm. */
  z.strictObject({ type: z.literal("requestSnapshot") }),
  z.strictObject({ type: z.literal("getJournal") }),
  /** Answered with `saved`. */
  z.strictObject({ type: z.literal("save"), slot: SaveSlotSchema.default("manual-1") }),
  /** Replace the world with a saved one. Answered with an error until saves exist (phase `25-save-load`). */
  z.strictObject({ type: z.literal("load"), data: z.string().min(1) }),
  /** Answered with `npcMind` (spec 205). */
  z.strictObject({ type: z.literal("inspectNpc"), npcId: idSchema("npc") }),
]);
export type ToWorker = z.infer<typeof ToWorkerSchema>;

const NamedSchema = <S extends z.ZodType>(id: S) => z.strictObject({ id, name: z.string() });

/** Worker → main thread. */
export const FromWorkerSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("sleepFinished"), time: GameTimeSchema }),
  z.strictObject({ type: z.literal("sleepFailed"), message: z.string() }),
  z.strictObject({ type: z.literal("performance"), performance: WorkerPerformanceSchema }),
  z.strictObject({ type: z.literal("performanceConfigured"), profile: PerformanceProfileSchema }),
  z.strictObject({ type: z.literal("brainConfigured"), model: z.string() }),
  z.strictObject({ type: z.literal("brainConfigureFailed"), message: z.string() }),
  /** The world exists and the loop runs. Carries the names that never change, so snapshots can leave them out. */
  z.strictObject({
    type: z.literal("ready"),
    /** Public opening premise, never private seed facts. */
    premise: z.string().nullable().optional(),
    seed: z.number().int(),
    mystery: z.string().nullable(),
    /** The model the brain talks to (`mock` offline). */
    model: z.string(),
    time: GameTimeSchema,
    places: z.array(NamedSchema(LocationIdSchema)),
    people: z.array(NamedSchema(idSchema("npc")).extend({ role: z.string().optional() })),
    things: z.array(
      NamedSchema(ObjectIdSchema).extend({
        description: z.string().optional(),
        container: z.boolean().optional(),
        sleepable: z.boolean().optional(),
      }),
    ),
  }),
  /** What rendering needs, four times a second while running (spec 203). */
  z.strictObject({ type: z.literal("snapshot"), snapshot: RenderSnapshotSchema }),
  /** Every event since the last batch, oldest first (spec 204). */
  z.strictObject({ type: z.literal("events"), events: z.array(WorldEventSchema) }),
  /** The villagers waiting on a model call now, by id; sent whenever that changes. */
  z.strictObject({ type: z.literal("thinking"), npcIds: z.array(idSchema("npc")) }),
  /** Whether the language model is reachable and how busy it is (spec 279); sent every 2 seconds, also while paused. */
  z.strictObject({ type: z.literal("modelStatus"), status: ModelStatusSchema }),
  /**
   * Something went wrong in the worker (spec 206). `stopped` is true if the loop paused because of it (the same step
   * kept failing); otherwise it carries on.
   */
  z.strictObject({ type: z.literal("error"), message: z.string(), stopped: z.boolean() }),
  z.strictObject({ type: z.literal("journal"), journal: JournalViewSchema }),
  /** The world as JSON, answering `save`. */
  z.strictObject({ type: z.literal("saved"), slot: SaveSlotSchema, data: z.string() }),
  z.strictObject({ type: z.literal("autosaved"), slot: z.literal("auto"), data: z.string() }),
  z.strictObject({ type: z.literal("saveFailed"), slot: SaveSlotSchema, message: z.string() }),
  z.strictObject({ type: z.literal("loaded"), snapshot: RenderSnapshotSchema }),
  z.strictObject({ type: z.literal("loadFailed"), message: z.string() }),
  /** Answering `inspectNpc`; null if there is no such villager. */
  z.strictObject({
    type: z.literal("npcMind"),
    npcId: idSchema("npc"),
    mind: NpcMindSchema.nullable(),
  }),
]);
export type FromWorker = z.infer<typeof FromWorkerSchema>;

/** Readable list of what was wrong with a message, one `path: problem` per issue. */
export function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "(message)"}: ${issue.message}`)
    .join("; ");
}
