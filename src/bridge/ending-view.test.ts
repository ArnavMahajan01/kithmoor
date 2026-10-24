import { expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { applyPlayerCommand } from "@sim/player/commands";
import { startingWorld } from "./starting-world";
import { buildEndingView, EndingViewSchema } from "./ending-view";
it("withholds the solution until a final outcome and uses the code-built summary", () => {
  const initial = startingWorld(42, "stolen-relic");
  expect(buildEndingView(initial)).toBeNull();
  const suspicion = applyPlayerCommand(initial, {
    type: "accuse",
    npc: npcId("npc:mara"),
    factIds: [],
  }).world;
  expect(buildEndingView(suspicion)).toBeNull();
  const wrong = applyPlayerCommand(initial, {
    type: "accuse",
    npc: npcId("npc:tom"),
    factIds: [],
  }).world;
  const ending = buildEndingView(wrong);
  expect(EndingViewSchema.safeParse(ending).success).toBe(true);
  expect(ending?.summary).toContain("The truth: it was Mara.");
  expect(ending?.days).toBe(initial.time.day);
});
