import { describe, expect, it } from "vitest";
import { startingWorld } from "@bridge/starting-world";
import { SaveSchema } from "./save-schema";
function fixture() {
  const world = startingWorld(42, "stolen-relic");
  return {
    version: 1,
    savedAt: "2026-10-24T00:00:00.000Z",
    world,
    rngState: world.rngState,
    meta: {
      day: world.time.day,
      location: world.player.location,
      mysteryId: world.mystery?.seedId ?? null,
    },
  };
}
describe("save schema", () => {
  it("accepts a created world with its mystery and seeded RNG", () => {
    const save = fixture();
    const parsed = SaveSchema.safeParse(save);
    expect(parsed.success ? parsed.data : parsed.error.issues).toEqual(save);
  });
  it("rejects inconsistent metadata and RNG", () => {
    const save = fixture();
    expect(SaveSchema.safeParse({ ...save, meta: { ...save.meta, day: 9 } }).success).toBe(false);
    expect(SaveSchema.safeParse({ ...save, rngState: [0, 0, 0, 0] }).success).toBe(false);
  });
  it("rejects malformed nested data and missing graph links", () => {
    const save = fixture();
    expect(
      SaveSchema.safeParse({
        ...save,
        world: { ...save.world, player: { ...save.world.player, id: "npc:tom" } },
      }).success,
    ).toBe(false);
    expect(
      SaveSchema.safeParse({
        ...save,
        world: { ...save.world, graph: { ...save.world.graph, neighbors: {} } },
      }).success,
    ).toBe(false);
  });
});
