import { z } from "zod";
import type { NpcId } from "@shared/ids";
import { compareStrings, sortedKeys } from "@shared/records";
import { ActorIdSchema } from "@sim/actors";
import { compareTime, GameTimeSchema } from "@sim/clock";
import { memoriesOf } from "@sim/memory/store";
import { ImportanceSchema, MemoryKindSchema, type MemoryRecord } from "@sim/memory/types";
import { RelationshipSchema } from "@sim/relationships";
import type { WorldState } from "@sim/world";

// One villager's mind, on request (spec 205), for the Mind Inspector: what they last thought and are trying to do,
// today's goals, the memories that matter most to them, what they make of the player, and how they feel about
// everyone. It is asked for one villager at a time and never goes into the 4 Hz snapshots, which stay small.

/** How many memories the inspector shows. */
export const TOP_MEMORIES = 5;

export const InspectedMemorySchema = z.strictObject({
  text: z.string(),
  kind: MemoryKindSchema,
  importance: ImportanceSchema,
  time: GameTimeSchema,
});

export const NpcMindSchema = z.strictObject({
  thought: z.string().nullable(),
  intent: z.string().nullable(),
  goals: z.array(z.string()),
  /** The most important memories, newest first among equals. At most `TOP_MEMORIES`. */
  topMemories: z.array(InspectedMemorySchema),
  /** Empty until their first night's reflection. */
  opinionOfPlayer: z.string(),
  /** How they feel about each person, by id (other villagers and `player`). */
  relationships: z.array(RelationshipSchema.extend({ with: ActorIdSchema })),
});
export type NpcMind = z.infer<typeof NpcMindSchema>;

/** Most important first; among equals, the newest first; then by id so ties always break the same way. */
function byImportance(a: MemoryRecord, b: MemoryRecord): number {
  return b.importance - a.importance || compareTime(b.time, a.time) || compareStrings(a.id, b.id);
}

/**
 * The villager's mind as the inspector shows it, or null if there is no such villager.
 * Time O(M log M + R log R) for M memories (at most 400) and R relationships.
 */
export function inspectNpc(world: WorldState, npcId: NpcId): NpcMind | null {
  const npc = world.npcs[npcId];
  if (!npc) return null;
  const topMemories = [...memoriesOf(world, npcId)]
    .sort(byImportance)
    .slice(0, TOP_MEMORIES)
    .map(({ text, kind, importance, time }) => ({ text, kind, importance, time }));
  const feelings = world.relationships[npcId] ?? {};
  const relationships = sortedKeys(feelings).flatMap((id) => {
    const relationship = feelings[id];
    return relationship ? [{ with: id, ...relationship }] : [];
  });
  return {
    thought: npc.lastThought,
    intent: npc.currentIntent,
    goals: [...npc.goals],
    topMemories,
    opinionOfPlayer: npc.opinionOfPlayer,
    relationships,
  };
}
