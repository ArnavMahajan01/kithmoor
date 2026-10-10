import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { energyWord, hungerWord, personaBlock, shortBackstory } from "./persona";
import { world } from "../../test-support";

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const start = world();

describe("personaBlock for each starter villager", () => {
  for (const profile of STARTER_NPCS) {
    const state = start.npcs[profile.id];
    if (!state) throw new Error(`no state for ${profile.id}`);

    it(`${profile.name}: stays under 120 words and matches the snapshot`, () => {
      const text = personaBlock(profile, state);
      expect(words(text)).toBeLessThan(120);
      expect(text).toMatchSnapshot();
    });
  }

  it("has no ids and nothing from beyond the profile and state", () => {
    for (const profile of STARTER_NPCS) {
      const state = start.npcs[profile.id];
      if (!state) continue;
      expect(personaBlock(profile, state)).not.toMatch(/\b(npc|obj|loc):/);
    }
  });
});

describe("how the villager feels, in words", () => {
  it("turns energy into a word", () => {
    expect([100, 70, 69, 40, 39, 15, 14, 0].map(energyWord)).toEqual([
      "rested",
      "rested",
      "a little tired",
      "a little tired",
      "tired",
      "tired",
      "exhausted",
      "exhausted",
    ]);
  });

  it("turns hunger into a word", () => {
    expect([0, 24, 25, 49, 50, 74, 75, 100].map(hungerWord)).toEqual([
      "not hungry",
      "not hungry",
      "a little hungry",
      "a little hungry",
      "hungry",
      "hungry",
      "starving",
      "starving",
    ]);
  });

  it("says tired and hungry in the block", () => {
    const mara = STARTER_NPCS[0];
    if (!mara) throw new Error("no cast");
    const text = personaBlock(mara, { mood: "worried", energy: 10, hunger: 80 });
    expect(text).toContain("you feel worried, you are exhausted, and you are starving");
  });
});

describe("shortBackstory", () => {
  const story =
    "First sentence here. Second sentence goes on a bit. Third is the longest of them all by far.";

  it("keeps whole sentences up to the limit", () => {
    expect(shortBackstory(story, 55)).toBe("First sentence here. Second sentence goes on a bit.");
    expect(shortBackstory(story, 30)).toBe("First sentence here.");
  });

  it("always keeps at least the first sentence, even if it is long", () => {
    expect(shortBackstory(story, 5)).toBe("First sentence here.");
  });

  it("returns a short story unchanged", () => {
    expect(shortBackstory("Just one sentence.")).toBe("Just one sentence.");
    expect(shortBackstory("No full stop at the end")).toBe("No full stop at the end");
  });
});
