import { describe, expect, it } from "vitest";
import {
  conversationId,
  eventId,
  factId,
  isId,
  locationId,
  memoryId,
  nextId,
  npcId,
  objectId,
  rumorId,
  type NpcId,
} from "./ids";

describe("id constructors", () => {
  it("accept values with the right prefix", () => {
    expect(npcId("npc:mara")).toBe("npc:mara");
    expect(objectId("obj:relic")).toBe("obj:relic");
    expect(locationId("loc:river")).toBe("loc:river");
    expect(factId("fact:mara-saw-relic")).toBe("fact:mara-saw-relic");
    expect(memoryId("mem:12")).toBe("mem:12");
    expect(eventId("evt:3")).toBe("evt:3");
    expect(conversationId("conv:1")).toBe("conv:1");
    expect(rumorId("rumor:1")).toBe("rumor:1");
  });

  it("reject a wrong or missing prefix", () => {
    expect(() => npcId("obj:relic")).toThrow(TypeError);
    expect(() => npcId("mara")).toThrow(TypeError);
    expect(() => locationId("location:river")).toThrow(TypeError);
  });

  it("reject an empty or malformed name", () => {
    expect(() => npcId("npc:")).toThrow(TypeError);
    expect(() => npcId("npc:Mara")).toThrow(TypeError);
    expect(() => npcId("npc:old mara")).toThrow(TypeError);
    expect(() => npcId("npc:a:b")).toThrow(TypeError);
  });

  it("isId narrows without throwing", () => {
    expect(isId("obj", "obj:relic")).toBe(true);
    expect(isId("obj", "npc:mara")).toBe(false);
  });

  it("keeps id kinds apart at compile time", () => {
    const greet = (id: NpcId): string => id;
    // @ts-expect-error an ObjectId is not an NpcId
    greet(objectId("obj:relic"));
    // @ts-expect-error a plain string is not an NpcId
    greet("npc:mara");
    expect(greet(npcId("npc:mara"))).toBe("npc:mara");
  });
});

describe("nextId", () => {
  it("counts up per prefix without mutating the input", () => {
    const start = {};
    const a = nextId("mem", start);
    const b = nextId("mem", a.counters);
    const c = nextId("evt", b.counters);
    expect([a.id, b.id, c.id]).toEqual(["mem:1", "mem:2", "evt:1"]);
    expect(c.counters).toEqual({ mem: 2, evt: 1 });
    expect(start).toEqual({});
  });

  it("is deterministic", () => {
    expect(nextId("conv", { conv: 4 })).toEqual(nextId("conv", { conv: 4 }));
  });
});
