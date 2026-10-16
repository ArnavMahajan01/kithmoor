import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { npcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import { buildNames } from "@sim/perception-text";
import { startingWorld } from "./runner";
import { paint, transcriptLines, useColor } from "./transcript";

const TOM = npcId("npc:tom");
const ESC = String.fromCharCode(27);
const names = buildNames(startingWorld(42, "stolen-relic"), STARTER_NPCS);

describe("the transcript (spec 188)", () => {
  it("puts a heading on each new minute and colours by kind", () => {
    const events = [
      {
        type: "said",
        id: "evt:1",
        time: { day: 1, minute: 420 },
        actorId: TOM,
        locationId: "loc:river",
        text: "Hello",
        toId: null,
      },
      {
        type: "action_rejected",
        id: "evt:2",
        time: { day: 1, minute: 420 },
        actorId: TOM,
        locationId: "loc:river",
        action: "move_to",
        reason: "No.",
        memorable: true,
      },
      { type: "think_started", id: "evt:3", time: { day: 1, minute: 421 }, actorId: TOM },
    ] as unknown as WorldEvent[];
    const last = { value: null as string | null };
    const lines = transcriptLines(events, names, last);
    expect(lines.map((l) => l.kind)).toEqual(["heading", "speech", "rejection"]);
    expect(lines[0]?.text).toBe("── Day 1, 07:00 ──");
    expect(paint(lines[2] ?? { kind: "plain", text: "" }, true)).toMatch(
      new RegExp(`^${ESC}\\[31m`),
    );
    expect(paint(lines[2] ?? { kind: "plain", text: "" }, false)).not.toContain(ESC);
    // The same minute again: no second heading.
    expect(transcriptLines(events.slice(0, 1), names, last).map((l) => l.kind)).toEqual(["speech"]);
  });

  it("colours only a terminal, unless NO_COLOR or FORCE_COLOR say otherwise", () => {
    expect(useColor({ isTTY: true }, {})).toBe(true);
    expect(useColor({ isTTY: false }, {})).toBe(false);
    expect(useColor({ isTTY: true }, { NO_COLOR: "1" })).toBe(false);
    expect(useColor({ isTTY: false }, { FORCE_COLOR: "1" })).toBe(true);
  });
});
