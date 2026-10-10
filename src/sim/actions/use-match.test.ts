import { describe, expect, it } from "vitest";
import { matchUseRule, type UseSubject, type UseTarget } from "./use-match";
import type { UseRule } from "./use-rules";

const rule = (id: string, rest: Partial<UseRule> = {}): UseRule => ({
  id,
  when: {},
  effects: [],
  minutes: 1,
  message: "Done.",
  ...rest,
});

const lantern: UseSubject = {
  tags: ["tool", "light"],
  properties: { flammable: true, lit: false },
};
const river: UseTarget = { tags: ["outdoors", "water"], properties: {}, changeable: false };
const bucket: UseTarget = { tags: ["vessel"], properties: { wet: false }, changeable: true };

describe("matchUseRule", () => {
  it("returns the first rule that fits, so rule order is respected", () => {
    const first = rule("first", { when: { objectTags: ["light"] } });
    const second = rule("second", { when: { objectTags: ["light"] } });
    expect(matchUseRule([first, second], lantern)?.id).toBe("first");
    expect(matchUseRule([second, first], lantern)?.id).toBe("second");
  });

  it("skips earlier rules that don't fit", () => {
    const rules = [
      rule("wrong-tag", { when: { objectTags: ["food"] } }),
      rule("wrong-prop", { when: { objectProps: { lit: true } } }),
      rule("fits", { when: { objectTags: ["light"], objectProps: { lit: false } } }),
    ];
    expect(matchUseRule(rules, lantern)?.id).toBe("fits");
  });

  it("returns nothing when no rule fits, or there are no rules", () => {
    expect(matchUseRule([rule("a", { when: { objectTags: ["food"] } })], lantern)).toBeUndefined();
    expect(matchUseRule([], lantern)).toBeUndefined();
  });

  it("needs every listed tag, not just one", () => {
    const both = rule("both", { when: { objectTags: ["tool", "light"] } });
    const extra = rule("extra", { when: { objectTags: ["tool", "light", "heavy"] } });
    expect(matchUseRule([both], lantern)?.id).toBe("both");
    expect(matchUseRule([extra], lantern)).toBeUndefined();
  });

  it("matches property values exactly: false is not the same as unset, and true is not 1", () => {
    const dry = rule("dry", { when: { objectProps: { wet: false } } });
    expect(matchUseRule([dry], lantern)).toBeUndefined();
    expect(matchUseRule([dry], { tags: [], properties: { wet: false } })?.id).toBe("dry");
    expect(
      matchUseRule([rule("n", { when: { objectProps: { value: 5 } } })], {
        tags: [],
        properties: { value: 6 },
      }),
    ).toBeUndefined();
    expect(
      matchUseRule([rule("n", { when: { objectProps: { value: 5 } } })], {
        tags: [],
        properties: { value: 5 },
      })?.id,
    ).toBe("n");
  });

  it("matches the target's tags and properties", () => {
    const fill = rule("fill", { when: { objectTags: ["light"], targetTags: ["water"] } });
    expect(matchUseRule([fill], lantern, river)?.id).toBe("fill");
    expect(matchUseRule([fill], lantern, bucket)).toBeUndefined();
    const wetOnly = rule("wet-only", { when: { targetProps: { wet: false } } });
    expect(matchUseRule([wetOnly], lantern, bucket)?.id).toBe("wet-only");
    expect(matchUseRule([wetOnly], lantern, river)).toBeUndefined();
  });

  it("needs a target when the rule has conditions on one", () => {
    const needsTarget = rule("needs-target", { when: { targetTags: ["water"] } });
    expect(matchUseRule([needsTarget], lantern)).toBeUndefined();
    expect(matchUseRule([needsTarget], lantern, river)?.id).toBe("needs-target");
  });

  it("lets a rule with no target conditions fit with or without a target", () => {
    const light = rule("light", { when: { objectTags: ["light"] } });
    expect(matchUseRule([light], lantern)?.id).toBe("light");
    expect(matchUseRule([light], lantern, river)?.id).toBe("light");
    expect(matchUseRule([light], lantern, bucket)?.id).toBe("light");
  });

  it("only applies an effect on the target to a target that can be changed", () => {
    const wetIt = rule("wet-it", {
      when: { targetTags: ["vessel"] },
      effects: [{ on: "target", set: "wet", value: true }],
    });
    expect(matchUseRule([wetIt], lantern, bucket)?.id).toBe("wet-it");
    const place: UseTarget = { tags: ["vessel"], properties: {}, changeable: false };
    expect(matchUseRule([wetIt], lantern, place)).toBeUndefined();
    expect(matchUseRule([wetIt], lantern)).toBeUndefined();
    const noCondition = rule("no-condition", {
      effects: [{ on: "target", set: "wet", value: true }],
    });
    expect(matchUseRule([noCondition], lantern)).toBeUndefined();
    expect(matchUseRule([noCondition], lantern, bucket)?.id).toBe("no-condition");
  });

  it("ignores effects on the object or the room when deciding about the target", () => {
    const here = rule("here", { effects: [{ on: "here", set: "hidden", value: false }] });
    expect(matchUseRule([here], lantern)?.id).toBe("here");
    expect(matchUseRule([here], lantern, river)?.id).toBe("here");
  });

  it("does not change the rules or the subjects", () => {
    const rules = [rule("a", { when: { objectTags: ["light"] } })];
    const before = structuredClone({ rules, lantern, river });
    matchUseRule(rules, lantern, river);
    expect({ rules, lantern, river }).toEqual(before);
  });
});
