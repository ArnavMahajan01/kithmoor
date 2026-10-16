import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatAt, parsePlayerScript, scheduleScript } from "./player-script";

const script = (text: string) => {
  const parsed = parsePlayerScript(text);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.value;
};

describe("player scripts (spec 191)", () => {
  it("reads timed commands, including visit and say", () => {
    const parsed = script(
      JSON.stringify([
        { at: "Day 2 09:00", cmd: { type: "visit", npc: "npc:tom" } },
        { at: "Daily 09:30", cmd: { type: "say", text: "Morning." } },
      ]),
    );
    expect(parsed).toHaveLength(2);
  });

  it("rejects a bad time, an unknown command, or bad JSON with a readable message", () => {
    for (const text of [
      JSON.stringify([{ at: "Tuesday", cmd: { type: "wait", minutes: 5 } }]),
      JSON.stringify([{ at: "Day 1 25:00", cmd: { type: "wait", minutes: 5 } }]),
      JSON.stringify([{ at: "Day 1 09:00", cmd: { type: "fly" } }]),
      "[{",
    ]) {
      expect(parsePlayerScript(text).ok, text).toBe(false);
    }
  });

  it("schedules commands in time order, ties in script order, and repeats Daily ones each day", () => {
    const parsed = script(
      JSON.stringify([
        { at: "Daily 08:00", cmd: { type: "wait", minutes: 1 } },
        { at: "Day 1 07:00", cmd: { type: "wait", minutes: 2 } },
        { at: "Day 2 08:00", cmd: { type: "wait", minutes: 3 } },
      ]),
    );
    const due = scheduleScript(parsed, { day: 1, minute: 6 * 60 }, { day: 3, minute: 0 });
    expect(due.map((d) => [formatAt(d.time), d.order])).toEqual([
      ["Day 1 07:00", 1],
      ["Day 1 08:00", 0],
      ["Day 2 08:00", 0],
      ["Day 2 08:00", 2],
    ]);
  });

  it("leaves out commands before the start or from the end on", () => {
    const parsed = script(
      JSON.stringify([{ at: "Daily 05:00", cmd: { type: "wait", minutes: 1 } }]),
    );
    const due = scheduleScript(parsed, { day: 1, minute: 6 * 60 }, { day: 2, minute: 5 * 60 });
    expect(due).toEqual([]);
  });

  it("the ask-everyone fixture is a valid script", () => {
    const text = readFileSync("tools/fixtures/player-ask-everyone.json", "utf8");
    const parsed = script(text);
    expect(parsed.some((entry) => entry.cmd.type === "accuse")).toBe(true);
    expect(new Set(parsed.flatMap((e) => (e.cmd.type === "visit" ? [e.cmd.npc] : [])))).toEqual(
      new Set(["npc:mara", "npc:tom", "npc:elda"]),
    );
  });
});
