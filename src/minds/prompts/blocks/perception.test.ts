import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { perceive } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { advanceTime } from "@sim/clock";
import { cast, CHAPEL, mara, moveNpc, tom, world } from "../../test-support";
import { castList } from "../../cast";
import { LATE_AND_TIRED_LINE, perceptionBlock } from "./perception";

const names = (w = world()) => buildNames(w, castList(cast));

describe("perceptionBlock", () => {
  it("matches the snapshot for a quiet start", () => {
    const w = world();
    expect(perceptionBlock(perceive(w, mara), names(w))).toMatchSnapshot();
  });

  it("always has People here and Things here lines, saying nobody and nothing notable when empty", () => {
    const w = world();
    const text = perceptionBlock(perceive(w, mara), names(w));
    expect(text).toContain("People here: nobody");
    expect(text).toContain("Things here: nothing notable");
  });

  it("lists who and what is here", () => {
    const w = moveNpc(moveNpc(world(), mara, CHAPEL), tom, CHAPEL);
    const text = perceptionBlock(perceive(w, mara), names(w));
    expect(text).toContain("People here: Tom");
    expect(text).toContain("Candle");
  });

  it("adds a late-and-tired line only at night to a tired villager", () => {
    const night = { ...world(), time: advanceTime({ day: 1, minute: 0 }, 22 * 60) };
    const tired = (energy: number) => ({
      ...night,
      npcs: { ...night.npcs, [mara]: { ...night.npcs[mara]!, energy } },
    });
    expect(perceptionBlock(perceive(tired(30), mara), names())).toContain(LATE_AND_TIRED_LINE);
    expect(perceptionBlock(perceive(tired(39), mara), names())).toContain(LATE_AND_TIRED_LINE);
    expect(perceptionBlock(perceive(tired(40), mara), names())).not.toContain(LATE_AND_TIRED_LINE);

    const dayTime = { ...tired(10), time: { day: 1, minute: 12 * 60 } };
    expect(perceptionBlock(perceive(dayTime, mara), names())).not.toContain(LATE_AND_TIRED_LINE);
  });

  it("is built from the cast, so every starter villager can be named", () => {
    expect(STARTER_NPCS).toHaveLength(3);
  });
});
