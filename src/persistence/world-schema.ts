import { FILTER_COUNTER_KEYS } from "@shared/filter-counts";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { ActorIdSchema } from "@sim/actors";
import { GameTimeSchema } from "@sim/clock";
import { ActionSchema } from "@sim/actions/types";
import { MAX_PLAN_STEPS } from "@sim/actions/plan-state";
import { UseRuleSchema } from "@sim/actions/use-rules";
import { ConversationSchema } from "@sim/conversation/types";
import { WorldEventSchema } from "@sim/events";
import { checkInvariants } from "@sim/invariants";
import { ClaimCountsSchema } from "@sim/knowledge/claim-category";
import { FactSchema } from "@sim/knowledge/facts";
import { KnownFactSchema } from "@sim/knowledge/knowledge";
import { LieSchema } from "@sim/knowledge/lies";
import { RumorSchema } from "@sim/knowledge/rumors";
import { SecrecySchema } from "@sim/knowledge/secrets";
import { LocationSchema } from "@sim/locations";
import { MemoryRecordSchema } from "@sim/memory/types";
import { NudgeSchema, OUTCOMES, SolutionSchema, TimelineEventSchema } from "@sim/mystery/types";
import { GOALS_MAX } from "@sim/npc-profile";
import { RECENT_INTENTS_MAX } from "@sim/npc-state";
import { ObjectSchema } from "@sim/objects";
import { PlacementSchema } from "@sim/placement";
import { RelationshipSchema } from "@sim/relationships";
import { JournalSchema } from "@sim/player/journal";
import type { WorldState } from "@sim/world";

const count = z.number().int().nonnegative();
const day = z.number().int().positive();
const npc = idSchema("npc"),
  loc = idSchema("loc"),
  fact = idSchema("fact");
/** The four unsigned words used by restoreRng, without reseeding or advancing it. */
export const RngStateSchema = z.array(z.number().int().min(0).max(0xffff_ffff)).length(4);
const actor = z.strictObject({
  id: ActorIdSchema,
  location: loc,
  offMap: z.boolean().optional(),
  presentSince: GameTimeSchema.optional(),
  activity: z.string(),
  busyUntil: GameTimeSchema.nullable(),
  pending: z.strictObject({ type: z.literal("move_to"), from: loc, to: loc }).nullable(),
});
const villager = actor.extend({
  id: npc,
  energy: z.number().min(0).max(100),
  hunger: z.number().min(0).max(100),
  mood: z.string(),
  currentIntent: z.string().nullable(),
  lastThought: z.string().nullable(),
  goals: z.array(z.string()).max(GOALS_MAX),
  pinnedGoals: z.array(z.string()).max(GOALS_MAX),
  opinionOfPlayer: z.string(),
  recentIntents: z.array(z.string()).max(RECENT_INTENTS_MAX),
  inConversation: idSchema("conv").nullable(),
  thinking: z.boolean(),
  thinkingSince: GameTimeSchema.nullable(),
  fallbacks: count,
  plan: z.array(ActionSchema).max(MAX_PLAN_STEPS),
  watchFor: z.array(ActorIdSchema),
  heardUpTo: count,
  nextThinkAt: GameTimeSchema,
});

/** Full external world boundary. Shape first, then cross-record simulation invariants. O(world size). */
export const WorldSchema: z.ZodType<WorldState> = z
  .strictObject({
    time: GameTimeSchema,
    graph: z.strictObject({
      locations: z.record(loc, LocationSchema),
      neighbors: z.record(loc, z.array(z.strictObject({ to: loc, minutes: count }))),
    }),
    objects: z.record(idSchema("obj"), ObjectSchema),
    placements: z.record(idSchema("obj"), PlacementSchema),
    npcs: z.record(npc, villager),
    player: actor.extend({ id: z.literal("player") }),
    useRules: z.array(UseRuleSchema),
    events: z.array(WorldEventSchema),
    counters: z.partialRecord(
      z.enum(["npc", "obj", "loc", "fact", "mem", "evt", "conv", "rumor", ...FILTER_COUNTER_KEYS]),
      count,
    ),
    refereeCalls: z.record(z.string().regex(/^[1-9]\d*$/), z.record(npc, count)),
    memories: z.record(npc, z.array(MemoryRecordSchema)),
    observedUpTo: count,
    reflections: z.record(
      npc,
      z.strictObject({
        npcId: npc,
        day,
        status: z.enum(["queued", "done", "failed"]),
        questions: z.array(z.string()),
      }),
    ),
    relationships: z.record(npc, z.record(ActorIdSchema, RelationshipSchema)),
    facts: z.record(fact, FactSchema),
    knowledge: z.record(ActorIdSchema, z.record(fact, KnownFactSchema)),
    secrets: z.record(npc, z.record(fact, SecrecySchema)),
    rumors: z.array(RumorSchema),
    lies: z.array(LieSchema),
    claimCounts: ClaimCountsSchema,
    claimsCheckedUpTo: count,
    conversations: z.record(idSchema("conv"), ConversationSchema),
    conversationCooldowns: z.record(z.string(), GameTimeSchema),
    journal: JournalSchema,
    mystery: z
      .strictObject({
        seedId: z.string().min(1),
        title: z.string(),
        premise: z.string(),
        solution: SolutionSchema,
        timeline: z.array(TimelineEventSchema),
        timelineDone: z.array(z.string()),
        nudges: z.array(NudgeSchema),
        nudgeLog: z.array(z.strictObject({ day, time: GameTimeSchema, nudge: NudgeSchema })),
        directorPins: z.array(z.strictObject({ npc, goal: z.string(), day })),
        personaNotes: z.record(npc, z.string()),
        progress: z.array(z.strictObject({ day, known: count, total: count })),
      })
      .nullable(),
    outcome: z.enum(OUTCOMES).nullable(),
    rngState: RngStateSchema,
  })
  .superRefine((world, ctx) => {
    for (const message of checkInvariants(world)) ctx.addIssue({ code: "custom", message });
    for (const [id, place] of Object.entries(world.graph.locations)) {
      if (place.id !== id || !world.graph.neighbors[place.id])
        ctx.addIssue({ code: "custom", message: `Invalid location graph entry ${id}` });
    }
    for (const [id, neighbors] of Object.entries(world.graph.neighbors)) {
      if (!world.graph.locations[id as keyof typeof world.graph.locations])
        ctx.addIssue({ code: "custom", message: `Unknown graph location ${id}` });
      for (const neighbor of neighbors) {
        const reverse = world.graph.neighbors[neighbor.to];
        if (!reverse?.some((edge) => edge.to === id && edge.minutes === neighbor.minutes))
          ctx.addIssue({ code: "custom", message: `Invalid graph edge ${id} to ${neighbor.to}` });
      }
    }
  });
