import { feelingWords } from "@minds/prompts/blocks/relationships";
import { relativeTime } from "@minds/prompts/blocks/memories";
import { ActionSchema } from "@sim/actions/types";
import { z } from "zod";
import type { NpcId } from "@shared/ids";
import { compareStrings, sortedKeys } from "@shared/records";
import { ActorIdSchema } from "@sim/actors";
import { compareTime, GameTimeSchema } from "@sim/clock";
import { ImportanceSchema, MemoryKindSchema, type MemoryRecord } from "@sim/memory/types";
import { RelationshipSchema } from "@sim/relationships";
import type { WorldState } from "@sim/world";

// One villager's mind, on request (spec 205), for the Mind Inspector: what they last thought and are trying to do,
// today's goals, the memories that matter most to them, what they make of the player, and how they feel about
// everyone. It is asked for one villager at a time and never goes into the 4 Hz snapshots, which stay small.

/** How many memories the inspector shows. */
export const TOP_MEMORIES = 8;

export const InspectedMemorySchema = z.strictObject({
  text: z.string(),
  relativeTime: z.string().optional(),
  kind: MemoryKindSchema,
  importance: ImportanceSchema,
  time: GameTimeSchema,
});

export const InspectorDebugSchema = z.strictObject({
  prompt: z.string(),
  raw: z.string(),
  latencyMs: z.number().nonnegative(),
  promptVersion: z.string(),
  claims: z.array(z.string()),
});

export const NpcMindSchema = z.strictObject({
  debug: InspectorDebugSchema.optional(),
  plan: z.array(ActionSchema).default([]),
  thinking: z.boolean().default(false),
  thought: z.string().nullable(),
  intent: z.string().nullable(),
  goals: z.array(z.string()),
  pinnedGoals: z.array(z.string()).default([]),
  mood: z.string().default(""),
  energy: z.number().min(0).max(100).default(0),
  hunger: z.number().min(0).max(100).default(0),
  /** Memories in the last decision prompt, in prompt order. At most `TOP_MEMORIES`. */
  topMemories: z.array(InspectedMemorySchema),
  /** Empty until their first night's reflection. */
  opinionOfPlayer: z.string(),
  /** How they feel about each person, by id (other villagers and `player`). */
  relationships: z.array(
    RelationshipSchema.extend({ with: ActorIdSchema, phrase: z.string().optional() }),
  ),
});
export type NpcMind = z.infer<typeof NpcMindSchema>;

/**
 * The villager's mind as the inspector shows it, or null if there is no such villager.
 * Time O(K log K + R log R), space O(K + R), for K recalled memories (at most 8) and R relationships.
 */
export function inspectNpc(
  world: WorldState,
  npcId: NpcId,
  recalled: readonly MemoryRecord[] = [],
): NpcMind | null {
  const npc = world.npcs[npcId];
  if (!npc) return null;
  const topMemories = recalled
    .slice(0, TOP_MEMORIES)
    .sort((a, b) => compareTime(a.time, b.time) || compareStrings(a.id, b.id))
    .slice(0, TOP_MEMORIES)
    .map(({ text, kind, importance, time, count }) => ({
      text: count === undefined ? text : `${text} (${count} times)`,
      kind,
      importance,
      time,
      relativeTime: relativeTime(time, world.time),
    }));
  const feelings = world.relationships[npcId] ?? {};
  const relationships = sortedKeys(feelings).flatMap((id) => {
    const relationship = feelings[id];
    return relationship
      ? [
          {
            with: id,
            ...relationship,
            phrase: feelingWords(relationship) ?? "no strong feelings yet",
          },
        ]
      : [];
  });
  return {
    plan: npc.plan.map((action) => ({ ...action })),
    thinking: npc.thinking,
    thought: npc.lastThought,
    intent: npc.currentIntent,
    goals: [...npc.goals],
    pinnedGoals: [...npc.pinnedGoals],
    mood: npc.mood,
    energy: npc.energy,
    hunger: npc.hunger,
    topMemories,
    opinionOfPlayer: npc.opinionOfPlayer,
    relationships,
  };
}
