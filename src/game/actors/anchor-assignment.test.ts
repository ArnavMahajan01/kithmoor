import { describe, expect, it } from "vitest";
import type { LocationId, NpcId } from "@shared/ids";
import { assignAnchors } from "./anchor-assignment";

const TAVERN = "loc:tavern" as LocationId;
const WELL = "loc:well" as LocationId;
const id = (name: string) => `npc:${name}` as NpcId;

describe("anchor assignment (243)", () => {
  it("gives villagers at one place distinct anchors in id order, whatever order they come in", () => {
    const counts = () => 4;
    const one = assignAnchors(
      [
        { id: id("tom"), location: TAVERN },
        { id: id("elda"), location: TAVERN },
        { id: id("mara"), location: TAVERN },
      ],
      counts,
    );
    expect([...one]).toEqual([
      [id("elda"), 0],
      [id("mara"), 1],
      [id("tom"), 2],
    ]);
    const other = assignAnchors(
      [
        { id: id("mara"), location: TAVERN },
        { id: id("tom"), location: TAVERN },
        { id: id("elda"), location: TAVERN },
      ],
      counts,
    );
    expect(new Map(other)).toEqual(new Map(one));
    expect(new Set(one.values()).size).toBe(3);
  });

  it("numbers each place separately and wraps when there are more villagers than anchors", () => {
    const assigned = assignAnchors(
      [
        { id: id("a"), location: TAVERN },
        { id: id("b"), location: WELL },
        { id: id("c"), location: TAVERN },
        { id: id("d"), location: TAVERN },
      ],
      (location) => (location === TAVERN ? 2 : 0),
    );
    expect(assigned.get(id("a"))).toBe(0);
    expect(assigned.get(id("c"))).toBe(1);
    expect(assigned.get(id("d"))).toBe(0);
    expect(assigned.get(id("b"))).toBe(0);
  });
});
