import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { currentRoutine } from "@sim/routine";
import { goalsBlock, NO_GOALS_LINE } from "./goals";
import { world } from "../../test-support";

describe("goalsBlock", () => {
  it("renders empty goals as No particular plans.", () => {
    expect(NO_GOALS_LINE).toBe("No particular plans.");
    expect(goalsBlock({ goals: [] })).toBe("## What you want to do today\nNo particular plans.");
  });

  it("lists goals as bullets", () => {
    expect(goalsBlock({ goals: ["Open the chapel", "Tend the candles"] })).toBe(
      "## What you want to do today\n- Open the chapel\n- Tend the candles",
    );
  });

  it("shows the habit as a habit, not an order", () => {
    const text = goalsBlock({ goals: ["A"] }, { hint: "usually fishing by now" });
    expect(text).toContain(
      "Your habit at this time of day (not an order): usually fishing by now.",
    );
  });

  it("shows the habit even with no goals", () => {
    const text = goalsBlock({ goals: [] }, { hint: "usually asleep at home" });
    expect(text).toContain(NO_GOALS_LINE);
    expect(text).toContain("usually asleep at home");
  });

  it("matches the snapshot for each starter villager at dawn", () => {
    const start = world();
    const blocks = STARTER_NPCS.map((profile) => {
      const state = start.npcs[profile.id];
      if (!state) throw new Error("no state");
      return goalsBlock(state, currentRoutine(profile, "dawn"));
    });
    expect(blocks).toMatchSnapshot();
  });
});
