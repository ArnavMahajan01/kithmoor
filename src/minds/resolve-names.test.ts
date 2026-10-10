import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import {
  editDistance,
  normalizeName,
  PLAYER_CANDIDATE,
  resolveActor,
  resolveLocation,
  resolveName,
  resolveObject,
  typoAllowance,
  type NameCandidate,
} from "./resolve-names";

const rope = objectId("obj:rope");
const key = objectId("obj:chapel-key");
const relic = objectId("obj:relic");
const candle = objectId("obj:candle");
const candleStick = objectId("obj:candlestick");

const objects: NameCandidate<ReturnType<typeof objectId>>[] = [
  { id: rope, name: "Rope" },
  { id: key, name: "Chapel Key", aliases: ["key", "church key"] },
  { id: relic, name: "Saint's Relic", aliases: ["relic", "silver charm"] },
  { id: candle, name: "Candle" },
];

const tavern = locationId("loc:tavern");
const chapel = locationId("loc:chapel");
const cottageMara = locationId("loc:cottage-mara");
const cottageTom = locationId("loc:cottage-tom");
const places: NameCandidate<ReturnType<typeof locationId>>[] = [
  { id: tavern, name: "The Tavern", aliases: ["pub", "inn"] },
  { id: chapel, name: "The Chapel", aliases: ["church"] },
  { id: cottageMara, name: "Mara's Cottage" },
  { id: cottageTom, name: "Tom's Cottage" },
];

describe("normalizeName", () => {
  it("ignores case, extra spaces, end punctuation, and a leading article", () => {
    expect(normalizeName("  The   ROPE. ")).toBe("rope");
    expect(normalizeName("a Rope")).toBe("rope");
    expect(normalizeName("an apple")).toBe("apple");
    expect(normalizeName("some bread")).toBe("bread");
    expect(normalizeName("my lantern")).toBe("lantern");
    expect(normalizeName("Saint's Relic")).toBe("saint's relic");
  });
});

describe("resolveObject", () => {
  it('resolves "Rope", "the rope", and "rope " to obj:rope', () => {
    for (const written of ["Rope", "the rope", "rope ", "ROPE", "  The Rope  ", "a rope"]) {
      expect(resolveObject(written, objects), written).toBe(rope);
    }
  });

  it("resolves the exact name, a differently cased name, and the name without its article", () => {
    expect(resolveObject("Chapel Key", objects)).toBe(key);
    expect(resolveObject("chapel key", objects)).toBe(key);
    expect(resolveObject("the chapel key", objects)).toBe(key);
  });

  it("resolves aliases", () => {
    expect(resolveObject("key", objects)).toBe(key);
    expect(resolveObject("the church key", objects)).toBe(key);
    expect(resolveObject("relic", objects)).toBe(relic);
    expect(resolveObject("The Silver Charm", objects)).toBe(relic);
  });

  it("forgives a small typo in a longer name but not in a short one", () => {
    expect(resolveObject("chapl key", objects)).toBe(key);
    expect(resolveObject("candl", objects)).toBe(candle);
    // Swapping two letters is two edits, which is more than a six-letter name allows.
    expect(resolveObject("candel", objects)).toBeNull();
    expect(resolveObject("rop", objects)).toBeNull();
    expect(resolveObject("rpe", objects)).toBeNull();
  });

  it("returns null for something unknown or blank", () => {
    expect(resolveObject("sword", objects)).toBeNull();
    expect(resolveObject("", objects)).toBeNull();
    expect(resolveObject("   ", objects)).toBeNull();
    expect(resolveObject("the", objects)).toBeNull();
    expect(resolveObject("rope", [])).toBeNull();
  });

  it("returns null when the name fits two things equally well", () => {
    const both = [...objects, { id: candleStick, name: "Candle" }];
    expect(resolveObject("candle", both)).toBeNull();
    const aliased: NameCandidate<ReturnType<typeof objectId>>[] = [
      { id: rope, name: "Rope", aliases: ["cord"] },
      { id: candle, name: "Candle", aliases: ["cord"] },
    ];
    expect(resolveObject("cord", aliased)).toBeNull();
  });

  it("prefers a closer match and gives up on a tie at the same distance", () => {
    const near: NameCandidate<ReturnType<typeof objectId>>[] = [
      { id: rope, name: "Lantern" },
      { id: candle, name: "Lantern" },
    ];
    expect(resolveObject("lanterm", near)).toBeNull();
    const distinct: NameCandidate<ReturnType<typeof objectId>>[] = [
      { id: rope, name: "Lantern" },
      { id: candle, name: "Lanterns of old" },
    ];
    expect(resolveObject("lanterm", distinct)).toBe(rope);
  });

  it("prefers an exact match over a looser one", () => {
    const withTwo: NameCandidate<ReturnType<typeof objectId>>[] = [
      { id: rope, name: "Rope" },
      { id: candle, name: "rope", aliases: [] },
    ];
    expect(resolveObject("Rope", withTwo)).toBe(rope);
  });
});

describe("resolveLocation", () => {
  it("resolves names, names without the article, and aliases from content", () => {
    expect(resolveLocation("The Tavern", places)).toBe(tavern);
    expect(resolveLocation("tavern", places)).toBe(tavern);
    expect(resolveLocation("the pub", places)).toBe(tavern);
    expect(resolveLocation("the church", places)).toBe(chapel);
  });

  it("is null for a name that fits two cottages", () => {
    expect(resolveLocation("cottage", places)).toBeNull();
    expect(resolveLocation("Mara's Cottage", places)).toBe(cottageMara);
    expect(resolveLocation("tom's cottage", places)).toBe(cottageTom);
  });
});

describe("resolveActor", () => {
  const mara = npcId("npc:mara");
  const tom = npcId("npc:tom");
  const actors = [
    { id: mara, name: "Mara", aliases: ["Chapel keeper"] },
    { id: tom, name: "Tom", aliases: ["Fisherman"] },
    PLAYER_CANDIDATE,
  ];

  it("resolves names and roles", () => {
    expect(resolveActor("Mara", actors)).toBe(mara);
    expect(resolveActor("the fisherman", actors)).toBe(tom);
    expect(resolveActor("the chapel keeper", actors)).toBe(mara);
  });

  it("resolves the player however a villager might refer to them", () => {
    for (const written of ["the newcomer", "newcomer", "the player", "the stranger"]) {
      expect(resolveActor(written, actors), written).toBe("player");
    }
  });

  it("is null for someone unknown", () => {
    expect(resolveActor("Gareth", actors)).toBeNull();
  });
});

describe("editDistance and typoAllowance", () => {
  it("counts single-letter edits", () => {
    expect(editDistance("rope", "rope")).toBe(0);
    expect(editDistance("rope", "ropes")).toBe(1);
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("abc", "")).toBe(3);
  });

  it("allows no typos up to 4 letters, one up to 8, two beyond", () => {
    expect([1, 4, 5, 8, 9, 20].map(typoAllowance)).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it("resolveName is generic over ids", () => {
    expect(resolveName("x", [{ id: "a", name: "X" }])).toBe("a");
  });
});
