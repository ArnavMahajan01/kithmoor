import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { FARM } from "@content/locations";
import { BREAD } from "@content/objects";
import { npcId } from "@shared/ids";
import { PLAYER } from "./actors";
import { execGive } from "./actions/give";
import { good, holding, placeActor } from "./actions/test-support";
import { checkInvariants } from "./invariants";
import { NpcProfileSchema } from "./npc-profile";
import {
  adjustRelationship,
  applyRelationshipRule,
  createRelationships,
  NEUTRAL_RELATIONSHIP,
  PLAYER_START_RELATIONSHIP,
  relationshipOf,
  relationshipProblems,
  RELATIONSHIP_RULES,
} from "./relationships";
import { starterWorld, starterWorldInput } from "./test-world";
import { createWorld } from "./world";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");

describe("starting relationships", () => {
  it("cover every other villager and the player, for each of the three starter villagers", () => {
    const world = starterWorld();
    for (const id of [mara, tom, elda]) {
      const others = [mara, tom, elda].filter((other) => other !== id);
      expect(Object.keys(world.relationships[id] ?? {}).sort()).toEqual([...others, PLAYER].sort());
    }
  });

  it("are schema-validated data in the starter profiles", () => {
    for (const profile of STARTER_NPCS) {
      expect(NpcProfileSchema.safeParse(profile).success, profile.id).toBe(true);
    }
    expect(relationshipProblems(STARTER_NPCS)).toEqual([]);
  });

  it("treat the player as a stranger and anyone not listed as neutral", () => {
    const profiles = STARTER_NPCS.map((profile) => ({ ...profile, relationships: undefined }));
    const relationships = createRelationships(profiles);
    expect(relationships[mara]?.[PLAYER]).toEqual(PLAYER_START_RELATIONSHIP);
    expect(PLAYER_START_RELATIONSHIP.note).toMatch(/stranger/);
    expect(relationships[mara]?.[tom]).toEqual(NEUTRAL_RELATIONSHIP);
  });

  it("refuse a profile that names an unknown person or themselves", () => {
    const [first, ...rest] = STARTER_NPCS;
    if (!first) throw new Error("setup");
    const odd = {
      ...first,
      relationships: { "npc:ghost": NEUTRAL_RELATIONSHIP, [first.id]: NEUTRAL_RELATIONSHIP },
    };
    expect(() => createWorld({ ...starterWorldInput(), npcs: [odd, ...rest] })).toThrow(
      /unknown npc:ghost[\s\S]*with themselves/,
    );
  });
});

describe("adjustRelationship", () => {
  it("adds to trust and affection, keeps them within -10–10, and replaces the note", () => {
    let world = adjustRelationship(starterWorld(), mara, tom, { trust: 20, note: "  Good man.  " });
    expect(relationshipOf(world, mara, tom)).toMatchObject({ trust: 10, note: "Good man." });
    world = adjustRelationship(world, mara, tom, { affection: -25 });
    expect(relationshipOf(world, mara, tom)).toMatchObject({
      trust: 10,
      affection: -10,
      note: "Good man.",
    });
    expect(checkInvariants(world)).toEqual([]);
  });

  it("throws for an unknown villager or a relationship with oneself", () => {
    expect(() => adjustRelationship(starterWorld(), npcId("npc:nobody"), tom, {})).toThrow();
    expect(() => adjustRelationship(starterWorld(), tom, tom, {})).toThrow(/themselves/);
  });

  it("the checker catches a score out of range", () => {
    const world = starterWorld();
    const broken = {
      ...world,
      relationships: {
        ...world.relationships,
        [mara]: { [tom]: { trust: 12, affection: 0, note: "" } },
      },
    };
    expect(checkInvariants(broken).join("\n")).toMatch(/trust for npc:tom is 12/);
  });
});

describe("relationship rules", () => {
  it("gift +2 affection, lied -3 trust, falsely accused -4 trust, helped +1 both", () => {
    expect(RELATIONSHIP_RULES).toEqual({
      gift: { affection: 2 },
      lied: { trust: -3 },
      falsely_accused: { trust: -4 },
      helped: { trust: 1, affection: 1 },
    });
    const before = relationshipOf(starterWorld(), mara, tom);
    const helped = relationshipOf(
      applyRelationshipRule(starterWorld(), mara, tom, "helped"),
      mara,
      tom,
    );
    expect(helped).toMatchObject({ trust: before.trust + 1, affection: before.affection + 1 });
    const lied = relationshipOf(
      applyRelationshipRule(starterWorld(), mara, tom, "lied"),
      mara,
      tom,
    );
    expect(lied.trust).toBe(before.trust - 3);
  });

  it("a gift raises affection", () => {
    let world = placeActor(placeActor(starterWorld(), mara, FARM), tom, FARM);
    world = holding(world, tom, BREAD);
    const before = relationshipOf(world, mara, tom);
    world = good(execGive(world, tom, BREAD, mara)).world;
    expect(relationshipOf(world, mara, tom)).toEqual({
      ...before,
      affection: before.affection + 2,
    });
    expect(relationshipOf(world, tom, mara)).toEqual(relationshipOf(starterWorld(), tom, mara));
  });

  it("a gift to the player changes nothing, since the player keeps no relationships", () => {
    let world = placeActor(placeActor(starterWorld(), tom, FARM), PLAYER, FARM);
    world = holding(world, tom, BREAD);
    world = good(execGive(world, tom, BREAD, PLAYER)).world;
    expect(world.relationships).toEqual(starterWorld().relationships);
  });
});
