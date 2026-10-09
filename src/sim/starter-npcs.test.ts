import { describe, expect, it } from "vitest";
import { starterLocations } from "@content/locations";
import { starterObjects, starterPlacements } from "@content/objects";
import { ELDA, MARA, STARTER_NPCS, TOM } from "@content/npcs";
import { BACKSTORY_MAX_CHARS, NpcProfileSchema } from "./npc-profile";

// Checks the content data in src/content/npcs against the sim schema and the rest of the starter content.

describe("starter villagers", () => {
  it("has the three phase 0 villagers with unique ids", () => {
    expect(STARTER_NPCS.map((npc) => npc.id)).toEqual([MARA, TOM, ELDA]);
    expect(STARTER_NPCS.map((npc) => npc.name)).toEqual(["Mara", "Tom", "Elda"]);
  });

  it("passes NpcProfileSchema", () => {
    for (const npc of STARTER_NPCS) {
      expect(NpcProfileSchema.safeParse(npc).error, npc.id).toBeUndefined();
    }
  });

  it("gives each villager the role and traits the spec describes", () => {
    const [mara, tom, elda] = STARTER_NPCS;
    expect(mara?.role).toMatch(/chapel keeper/i);
    expect(mara?.traits).toEqual(expect.arrayContaining(["careful", "proud", "soft-spoken"]));
    expect(tom?.role).toMatch(/fisherman/i);
    expect(tom?.traits).toEqual(expect.arrayContaining(["chatty", "early riser", "observant"]));
    expect(elda?.role).toMatch(/tavern owner/i);
    expect(elda?.traits).toEqual(expect.arrayContaining(["sharp-tongued"]));
  });

  it("keeps backstories well under the limit and leaves secrets for the mystery seed", () => {
    for (const npc of STARTER_NPCS) {
      expect(npc.backstory.length, npc.id).toBeLessThan(BACKSTORY_MAX_CHARS);
      expect(npc.backstory, npc.id).not.toMatch(/relic|stole|stolen|secret/i);
    }
  });

  it("starts each villager at a home that exists, with its own cottage", () => {
    const locationIds = new Set(starterLocations.map((location) => location.id));
    for (const npc of STARTER_NPCS) expect(locationIds.has(npc.homeId), npc.id).toBe(true);
    expect(STARTER_NPCS.map((npc) => npc.homeId)).toEqual([
      "loc:cottage-mara",
      "loc:cottage-tom",
      "loc:cottage-elda",
    ]);
  });

  it("is referred to correctly by the starter objects", () => {
    const holders = new Set<string>();
    for (const object of starterObjects) {
      const placement = starterPlacements[object.id];
      if (placement && "heldBy" in placement) holders.add(placement.heldBy);
    }
    const npcIds = new Set<string>(STARTER_NPCS.map((npc) => npc.id));
    for (const holder of holders) expect(npcIds.has(holder), holder).toBe(true);
  });
});
