import { expect, it } from "vitest";
import { ALL_NPCS, STARTER_NPCS, ELDA, JORY, LUNE, PIP } from "@content/npcs";
import { FULL_CAST_RELATIONSHIPS } from "@content/relationships";
import { PLAYER } from "./actors";
import {
  createRelationships,
  relationshipProblems,
  RelationshipSchema,
  NEUTRAL_RELATIONSHIP,
  PLAYER_START_RELATIONSHIP,
} from "./relationships";

it("validates every authored pair without self/player/unknown entries and preserves original relationships", () => {
  const ids = new Set(ALL_NPCS.map((npc) => npc.id));
  for (const [source, row] of Object.entries(FULL_CAST_RELATIONSHIPS)) {
    expect([...ids]).toContain(source);
    for (const [target, value] of Object.entries(row ?? {})) {
      expect(target).not.toBe(source);
      expect(target).not.toBe(PLAYER);
      expect([...ids]).toContain(target);
      expect(RelationshipSchema.safeParse(value).success).toBe(true);
    }
  }
  const profiles = ALL_NPCS.map((npc) => ({
    ...npc,
    relationships: { ...npc.relationships, ...FULL_CAST_RELATIONSHIPS[npc.id] },
  }));
  expect(relationshipProblems(profiles)).toEqual([]);
  const relationships = createRelationships(profiles);
  expect(relationships[ELDA]?.[JORY]?.affection).toBe(7);
  expect(relationships[LUNE]?.[PIP]).toEqual(NEUTRAL_RELATIONSHIP);
  for (const profile of profiles)
    expect(relationships[profile.id]?.[PLAYER]).toEqual(PLAYER_START_RELATIONSHIP);
  for (const profile of STARTER_NPCS)
    for (const [target, value] of Object.entries(profile.relationships ?? {}))
      expect(relationships[profile.id]?.[target as keyof typeof profile.relationships]).toEqual(
        value,
      );
});
