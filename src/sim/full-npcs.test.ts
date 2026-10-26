import { expect, it } from "vitest";
import { ALL_NPCS, STARTER_NPCS } from "@content/npcs";
import { ALL_LOCATIONS } from "@content/locations";
import { NpcProfileSchema } from "./npc-profile";
import { TIME_OF_DAY_ORDER } from "./clock";
import { currentRoutine } from "./routine";

it("validates the expanded profiles, home references, distinct voices and every daily habit while preserving the starter cast", () => {
  expect(ALL_NPCS).toHaveLength(10);
  expect(ALL_NPCS.slice(0, 3)).toEqual(STARTER_NPCS);
  expect(new Set(ALL_NPCS.map((n) => n.id)).size).toBe(ALL_NPCS.length);
  expect(new Set(ALL_NPCS.map((n) => n.voicePitch)).size).toBe(ALL_NPCS.length);
  for (const npc of ALL_NPCS) {
    expect(NpcProfileSchema.safeParse(npc).success, npc.id).toBe(true);
    expect(
      ALL_LOCATIONS.some((l) => l.id === npc.homeId),
      npc.id,
    ).toBe(true);
    for (const phase of TIME_OF_DAY_ORDER)
      expect(currentRoutine(npc, phase), `${npc.id}:${phase}`).not.toBeNull();
  }
});
