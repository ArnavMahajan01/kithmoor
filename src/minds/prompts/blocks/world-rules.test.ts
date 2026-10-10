import { describe, expect, it } from "vitest";
import { world } from "../../test-support";
import { worldRulesBlock } from "./world-rules";

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const places = Object.values(world().graph.locations).map((location) => location.name);

describe("worldRulesBlock", () => {
  it("stays under 120 words with all ten starter places", () => {
    expect(places).toHaveLength(10);
    expect(words(worldRulesBlock(places))).toBeLessThan(120);
  });

  it("matches the snapshot", () => {
    expect(worldRulesBlock(places)).toMatchSnapshot();
  });

  it("names every kind of thing a body can do", () => {
    const text = worldRulesBlock(places).toLowerCase();
    for (const verb of ["walk", "pick up", "put something down", "give", "say", "use", "wait"]) {
      expect(text, verb).toContain(verb);
    }
  });

  it("says anything can be intended and the plan is how the body does it", () => {
    const text = worldRulesBlock(places);
    expect(text).toContain("You may intend anything.");
    expect(text).toContain("Your plan is how your body would do it");
  });

  it("lists the place names it is given, so plans use valid names", () => {
    const text = worldRulesBlock(["The Chapel", "The Tavern"]);
    expect(text).toContain("Places: The Chapel; The Tavern.");
  });

  it("copes with no places", () => {
    expect(worldRulesBlock([])).toContain("Places: none known.");
  });

  it("gives no example of a particular decision", () => {
    const text = worldRulesBlock(places);
    expect(text).not.toMatch(/\bfor example\b|\be\.g\.|\bsuch as\b/i);
    expect(text).not.toContain("{");
  });
});
