import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { npcId } from "@shared/ids";
import { buildNames } from "@sim/perception-text";
import { journalLines, parseLine } from "./interactive";
import { startingWorld } from "./runner";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const world = startingWorld(42, "stolen-relic");
const names = buildNames(world, STARTER_NPCS);

describe("interactive commands (spec 192)", () => {
  it("matches places, villagers and things loosely", () => {
    expect(parseLine("go riv", world, names)).toEqual({
      kind: "command",
      cmd: { type: "move_to", to: "loc:river" },
    });
    expect(parseLine("go the well", world, names)).toMatchObject({ cmd: { to: "loc:well" } });
    expect(parseLine("talk to Tom", world, names)).toEqual({
      kind: "command",
      cmd: { type: "talk", to: TOM },
    });
    expect(parseLine("accuse mara", world, names)).toEqual({
      kind: "command",
      cmd: { type: "accuse", npc: MARA, factIds: [] },
    });
    expect(parseLine("say Where were you last night?", world, names)).toEqual({
      kind: "command",
      cmd: { type: "say", text: "Where were you last night?" },
    });
  });

  it("carries on, waits, quits, shows things, and explains mistakes", () => {
    expect(parseLine("", world, names)).toEqual({ kind: "continue", minutes: 60 });
    expect(parseLine("wait 90", world, names)).toEqual({ kind: "continue", minutes: 90 });
    expect(parseLine("quit", world, names)).toEqual({ kind: "quit" });
    expect(parseLine("look", world, names).kind).toBe("info");
    expect(parseLine("go atlantis", world, names)).toMatchObject({ kind: "error" });
    expect(parseLine("take crown", world, names)).toMatchObject({ kind: "error" });
    expect(parseLine("give bread tom", world, names)).toMatchObject({ kind: "error" });
    expect(parseLine("fly", world, names)).toMatchObject({ kind: "error" });
    expect(journalLines(world)).toContain("  no clues yet");
  });
});
