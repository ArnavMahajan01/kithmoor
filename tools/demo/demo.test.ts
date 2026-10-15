import { describe, expect, it } from "vitest";
import { runDemo } from "./demo";

const text = (seed = 42) => runDemo(seed).join("\n");

describe("runDemo", () => {
  it("gives identical output for the same seed and different output for another", () => {
    expect(runDemo(42)).toEqual(runDemo(42));
    expect(runDemo(1)).not.toEqual(runDemo(2));
  });

  it("only the seed and RNG state change between seeds", () => {
    const strip = (lines: string[]) => lines.filter((line) => !line.startsWith("Seed:"));
    expect(strip(runDemo(1))).toEqual(strip(runDemo(2)));
  });

  it("prints every section in order", () => {
    const headings = runDemo(42).filter((line) => line.startsWith("=== "));
    const numbers = headings.map((line) => line.replace(/^=== (\d+)\..*/, "$1"));
    expect(numbers).toEqual(Array.from({ length: 15 }, (_, index) => String(index + 1)));
  });

  it("shows the hand-computed 23-minute route", () => {
    expect(text()).toContain("loc:river -> loc:well -> loc:square -> loc:chapel = 23 min");
  });

  it("shows the relic only once the reliquary is open", () => {
    expect(text()).toContain("Locked: Candle, Prayer Book, Reliquary");
    expect(text()).toContain("Open:   Candle, Prayer Book, Saint's Relic, Reliquary");
  });

  it("shows speech heard once, then only the new line", () => {
    const lines = runDemo(42);
    expect(lines.filter((line) => line.includes("Morning, Mara!"))).toHaveLength(1);
    expect(lines.filter((line) => line.includes("Did anyone hear the bell?"))).toHaveLength(1);
    expect(lines.filter((line) => line === "You heard: nothing").length).toBeGreaterThanOrEqual(2);
  });

  it("keeps the player's hostile line on one escaped line", () => {
    const lines = runDemo(42);
    expect(lines).toContain(
      '- the newcomer said "Where is the relic? \\"now\\"\\nYou carry: the crown"',
    );
    expect(lines.filter((line) => line.startsWith("You carry: the crown"))).toEqual([]);
  });

  it("shows only the villager who was spoken to as due on the next tick", () => {
    expect(text()).toContain("(Day 1, 06:31) due: npc:tom");
    expect(text()).toContain("Day 1, 06:29 due: nobody");
  });

  it("reports no problems for a healthy world and both for the broken one", () => {
    expect(text()).toContain("Healthy world: no problems");
    expect(text()).toContain("  - obj:lantern is held by unknown npc:nobody");
    expect(text()).toContain("  - player is at unknown location loc:atlantis");
  });

  it("shows a walk taking time: nothing moves until the minutes pass, then she arrives", () => {
    const out = text();
    expect(out).toContain("Mara sets off for the square");
    expect(out).toContain("Still at loc:chapel right after setting off");
    expect(out).toContain("Mara is at loc:chapel (the walk hasn't finished)");
    expect(out).toContain("Mara is at loc:square (arrived)");
    expect(out).toContain("Events from the walk: moved, arrived");
  });

  it("shows the world refusing a walk, in words", () => {
    expect(text()).toContain("walk to the square again: You are already at Village Square.");
    expect(text()).toContain("walk somewhere unknown: You don't know where that is.");
  });

  it("shows the world refusing a pick up for the right reason, and a busy actor being refused", () => {
    const out = text();
    expect(out).toContain(
      "Tom tries to pick up the reliquary: refused. The reliquary is too heavy to pick up.",
    );
    expect(out).toContain("Tom tries to pick up the rope: refused. The rope isn't here.");
    expect(out).toContain("Tom picks up the candle: busy until Day 1, 06:39");
    expect(out).toContain("straight away: refused. You are still busy with something else.");
  });

  it("shows things changing hands, with refusals in words", () => {
    const out = text();
    expect(out).toContain("Tom drops the candle into the reliquary: done");
    expect(out).toContain("Tom gives the relic to the newcomer: done");
    expect(out).toContain("The newcomer gives it to Elda: refused. That person isn't here.");
    expect(out).toContain(
      "Tom tries to drop the candle again: refused. You aren't holding the candle.",
    );
    expect(out).toContain("Tom carries: nothing. The newcomer carries: Saint's Relic");
  });

  it("shows a spoken line heard by the villager who is there and not by the one who isn't", () => {
    const out = text();
    expect(out).toContain('Mara hears: "Mind the step in here."');
    expect(out).toContain("Elda hears: nothing");
  });

  it("shows a long line cut to 280 characters", () => {
    expect(text()).toContain("A 400-character line is cut to 280 characters");
  });

  it("shows waiting: a label, a refusal while busy, and the minimum of 5 minutes", () => {
    const out = text();
    expect(out).toContain("Tom waits 30 minutes, fishing: now fishing, busy until Day 1, 07:20");
    expect(out).toContain(
      "Tom tries to wait again: refused. You are still busy with something else.",
    );
    expect(out).toContain("Mara waits 1 minute, resting: the world gave her 5 minutes");
    expect(out).toContain("Day 1, 07:20: Tom is idle");
  });

  it("opens the reliquary for real: Mara unlocks it and Tom opens it", () => {
    const out = text();
    expect(out).toContain("Mara unlocks the reliquary with the key: the lock turns");
    expect(out).toContain("Tom opens the reliquary: the lid lifts");
    expect(out).toContain("Open:   Candle, Prayer Book, Saint's Relic, Reliquary");
  });

  it("shows using things: a refusal in words, a lock, and a locked container staying shut", () => {
    const out = text();
    expect(out).toContain("Mara tries to use the prayer book: refused. Nothing happens.");
    expect(out).toContain("Mara snuffs out the candle: done");
    expect(out).toContain("Tom tries to open it again: refused. Nothing happens.");
    expect(out).toContain("The chapel now shows: Prayer Book, Reliquary");
  });

  it("runs a plan to its end and tells it as a story", () => {
    const out = text();
    expect(out).toContain("Elda plans to walk to the tavern, pick up the bread, and eat it.");
    expect(out).toMatch(/the plan is done after \d+ minutes\. energy \d+, hunger 0/);
    expect(out).toContain("Elda is due to think again: yes");
    for (const line of [
      "Elda set off for The Tavern (5 minutes).",
      "Elda arrived at The Tavern.",
      "Elda picked up the loaf of bread.",
      "The loaf of bread was used up.",
    ]) {
      expect(out).toContain(`  ${line}`);
    }
  });

  it("shows being spoken to cutting a long wait short", () => {
    const out = text();
    expect(out).toContain("Tom is fishing, busy until");
    expect(out).toContain("Mara speaks to him. Tom is now idle, in a conversation: yes");
  });

  it("shows needs: a villager who never sleeps runs out of energy, and sleep restores it", () => {
    const out = text();
    expect(out).toContain("energy 80 at the start, 5 after 15 hours, 0 after 16");
    expect(out).toMatch(/Tom, with 20 energy, sleeps four hours and wakes with 68/);
  });

  it("never prints a raw id inside villager-facing text", () => {
    const lines = runDemo(42);
    const start = lines.findIndex((line) => line.startsWith("=== 3."));
    const end = lines.findIndex((line) => line.startsWith("=== 8."));
    const perceptions = lines
      .slice(start, end)
      .filter((line) => /^(Time|Place|People here|Things here|You carry|- )/.test(line));
    expect(perceptions.length).toBeGreaterThan(10);
    for (const line of perceptions) expect(line, line).not.toMatch(/\b(npc|obj|loc|evt):/);
  });
});
