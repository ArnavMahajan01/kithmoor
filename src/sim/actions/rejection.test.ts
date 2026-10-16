import { describe, expect, expectTypeOf, it } from "vitest";
import {
  objectPhrase,
  reject,
  REJECTION_CODES,
  REJECTION_MESSAGES,
  type RejectionCode,
  type RejectionDetails,
} from "./rejection";

/** One example of details for every code. */
const examples: { [C in RejectionCode]: RejectionDetails[C] } = {
  not_here: { thing: "the relic" },
  not_holding: { thing: "the rope" },
  too_heavy: { thing: "the reliquary" },
  unreachable: { place: "Forest Edge" },
  not_present: { who: "Tom" },
  hands_full: {},
  nothing_happens: {},
  unknown_place: {},
  already_there: { place: "The Chapel" },
  busy: {},
  already_holding: { thing: "the rope" },
  closed: { thing: "the reliquary" },
  full: { thing: "the basket" },
  not_a_container: { thing: "the rope" },
  recipient_hands_full: {},
  not_free: { who: "Tom" },
  settled: {},
};

describe("rejection codes", () => {
  it("lists the codes the spec names, plus the ones movement and busy actors need", () => {
    for (const code of [
      "not_here",
      "not_holding",
      "too_heavy",
      "unreachable",
      "not_present",
      "hands_full",
      "nothing_happens",
    ]) {
      expect(REJECTION_CODES).toContain(code);
    }
    expect(REJECTION_CODES).toContain("unknown_place");
    expect(REJECTION_CODES).toContain("already_there");
    expect(REJECTION_CODES).toContain("busy");
    for (const code of [
      "already_holding",
      "closed",
      "full",
      "not_a_container",
      "recipient_hands_full",
    ]) {
      expect(REJECTION_CODES).toContain(code);
    }
  });

  it("has no duplicates, and exactly one message builder per code", () => {
    expect(new Set(REJECTION_CODES).size).toBe(REJECTION_CODES.length);
    expect(Object.keys(REJECTION_MESSAGES).sort()).toEqual([...REJECTION_CODES].sort());
    expectTypeOf<keyof typeof REJECTION_MESSAGES>().toEqualTypeOf<RejectionCode>();
  });

  it("builds a plain-English sentence for every code", () => {
    for (const code of REJECTION_CODES) {
      const { message } = reject(code, examples[code] as never);
      expect(message, code).toMatch(/^[A-Z].*[.]$/);
      expect(message, code).not.toMatch(/\b(npc|obj|loc|evt):/);
    }
  });

  it("keeps the code with its message", () => {
    expect(reject("hands_full", {})).toEqual({
      code: "hands_full",
      message: "Your hands are full.",
    });
  });
});

describe("messages", () => {
  it("says what is missing, in the actor's voice", () => {
    expect(reject("not_here", { thing: "the relic" }).message).toBe("The relic isn't here.");
    expect(reject("not_holding", { thing: "the rope" }).message).toBe(
      "You aren't holding the rope.",
    );
    expect(reject("too_heavy", { thing: "the reliquary" }).message).toBe(
      "The reliquary is too heavy to pick up.",
    );
    expect(reject("not_present", { who: "Tom" }).message).toBe("Tom isn't here.");
  });

  it("names the place for movement problems", () => {
    expect(reject("unreachable", { place: "Forest Edge" }).message).toBe(
      "You can't find a way to Forest Edge.",
    );
    expect(reject("already_there", { place: "The Chapel" }).message).toBe(
      "You are already at The Chapel.",
    );
    expect(reject("unknown_place", {}).message).toBe("You don't know where that is.");
  });

  it("names the container problems", () => {
    expect(reject("closed", { thing: "the reliquary" }).message).toBe("The reliquary is closed.");
    expect(reject("full", { thing: "the basket" }).message).toBe("The basket is full.");
    expect(reject("not_a_container", { thing: "the rope" }).message).toBe(
      "You can't put things inside the rope.",
    );
    expect(reject("already_holding", { thing: "the rope" }).message).toBe(
      "You are already holding the rope.",
    );
    expect(reject("recipient_hands_full", {}).message).toBe("Their hands are full.");
  });

  it("capitalises a person's name or a neutral phrase", () => {
    expect(reject("not_present", { who: "that person" }).message).toBe("That person isn't here.");
    expect(reject("not_present", { who: "Tom" }).message).toBe("Tom isn't here.");
  });

  it("covers the remaining plain cases", () => {
    expect(reject("nothing_happens", {}).message).toBe("Nothing happens.");
    expect(reject("busy", {}).message).toBe("You are still busy with something else.");
  });

  it("turns an object's name into a phrase for the middle of a sentence", () => {
    expect(objectPhrase("Saint's Relic")).toBe("the saint's relic");
    expect(reject("not_here", { thing: objectPhrase("Saint's Relic") }).message).toBe(
      "The saint's relic isn't here.",
    );
  });

  it("is a compile error to give a code the wrong details (and fails loudly if forced)", () => {
    expect(() => {
      // @ts-expect-error not_here needs a thing
      reject("not_here", { place: "x" });
    }).toThrow();
    expect(() => {
      // @ts-expect-error unknown codes are refused
      reject("exploded", {});
    }).toThrow();
  });
});
