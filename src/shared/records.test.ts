import { describe, expect, it } from "vitest";
import { compareStrings, entriesOf, sortedKeys } from "./records";

describe("compareStrings", () => {
  it("orders by code unit", () => {
    expect(compareStrings("a", "b")).toBe(-1);
    expect(compareStrings("b", "a")).toBe(1);
    expect(compareStrings("a", "a")).toBe(0);
    expect(compareStrings("Z", "a")).toBe(-1);
  });

  it("sorts ids the same way every time", () => {
    expect(["npc:tom", "npc:elda", "npc:mara"].sort(compareStrings)).toEqual([
      "npc:elda",
      "npc:mara",
      "npc:tom",
    ]);
  });
});

describe("sortedKeys and entriesOf", () => {
  const record = { "npc:tom": 3, "npc:elda": 1, "npc:mara": 2 };

  it("sorts keys regardless of insertion order", () => {
    expect(sortedKeys(record)).toEqual(["npc:elda", "npc:mara", "npc:tom"]);
  });

  it("returns entries without changing the record", () => {
    expect(entriesOf(record)).toEqual([
      ["npc:tom", 3],
      ["npc:elda", 1],
      ["npc:mara", 2],
    ]);
    expect(record["npc:tom"]).toBe(3);
  });
});
