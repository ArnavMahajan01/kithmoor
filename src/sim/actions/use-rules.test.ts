import { describe, expect, expectTypeOf, it } from "vitest";
import {
  PropertyEffectSchema,
  UseRuleSchema,
  type PropertyEffect,
  type UseRule,
} from "./use-rules";
import type { PropertyName } from "../properties";

const lightIt = {
  id: "light-source-on",
  when: { objectTags: ["light"], objectProps: { lit: false } },
  effects: [{ on: "object", set: "lit", value: true }],
  minutes: 1,
  message: "You light {object}.",
};

const issues = (input: unknown) =>
  UseRuleSchema.safeParse(input).error?.issues.map((issue) => issue.message) ?? [];

describe("UseRuleSchema", () => {
  it("accepts a valid rule unchanged", () => {
    expect(UseRuleSchema.safeParse(lightIt).data).toEqual(lightIt);
  });

  it("accepts the extras: a target condition, needs, consuming, and no effects", () => {
    const eat = {
      id: "eat-food",
      when: { objectProps: { edible: true }, targetTags: ["self"] },
      effects: [],
      needs: { hunger: -40 },
      consumes: true,
      minutes: 1,
      message: "You eat {object}.",
    };
    expect(UseRuleSchema.safeParse(eat).data).toEqual(eat);
  });

  it("rejects a rule whose effect uses an unknown property (the spec's check)", () => {
    const bad = { ...lightIt, effects: [{ on: "object", set: "shiny", value: true }] };
    expect(UseRuleSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects an unknown property in a condition", () => {
    expect(
      UseRuleSchema.safeParse({ ...lightIt, when: { objectProps: { shiny: true } } }).success,
    ).toBe(false);
    expect(
      UseRuleSchema.safeParse({ ...lightIt, when: { targetProps: { shiny: 1 } } }).success,
    ).toBe(false);
  });

  it("rejects the wrong kind of value, in an effect or a condition", () => {
    expect(issues({ ...lightIt, effects: [{ on: "object", set: "lit", value: 3 }] })).toEqual([
      "lit needs a flag (true or false)",
    ]);
    expect(issues({ ...lightIt, effects: [{ on: "object", set: "value", value: true }] })).toEqual([
      "value needs a number",
    ]);
    expect(issues({ ...lightIt, when: { objectProps: { wet: 5 } } })).toEqual([
      "wet has the wrong kind of value",
    ]);
  });

  it("rejects an effect aimed somewhere other than the object, the target, or here", () => {
    const bad = { ...lightIt, effects: [{ on: "villager", set: "lit", value: true }] };
    expect(UseRuleSchema.safeParse(bad).success).toBe(false);
    for (const on of ["object", "target", "here"]) {
      const ok = { ...lightIt, effects: [{ on, set: "lit", value: true }] };
      expect(UseRuleSchema.safeParse(ok).success, on).toBe(true);
    }
  });

  it("only allows {object} and {target} in the message", () => {
    expect(issues({ ...lightIt, message: "You light {lamp}." })).toEqual([
      "unknown placeholder {lamp} (use {object} or {target})",
    ]);
    expect(UseRuleSchema.safeParse({ ...lightIt, message: "{object} and {target}" }).success).toBe(
      true,
    );
  });

  it("rejects bad ids, blank messages, negative or fractional minutes, and unknown keys", () => {
    expect(UseRuleSchema.safeParse({ ...lightIt, id: "Light It" }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, id: "" }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, message: "  " }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, minutes: -1 }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, minutes: 1.5 }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, extra: true }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, when: { objectTag: ["x"] } }).success).toBe(false);
  });

  it("rejects empty needs and needs out of range", () => {
    expect(UseRuleSchema.safeParse({ ...lightIt, needs: {} }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, needs: { hunger: 101 } }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, needs: { hunger: -2.5 } }).success).toBe(false);
    expect(UseRuleSchema.safeParse({ ...lightIt, needs: { energy: 20 } }).success).toBe(true);
  });
});

describe("PropertyEffectSchema", () => {
  it("is a property from the closed vocabulary set to a value", () => {
    expect(
      PropertyEffectSchema.safeParse({ on: "target", set: "locked", value: false }).success,
    ).toBe(true);
    expect(
      PropertyEffectSchema.safeParse({ on: "target", set: "nope", value: false }).success,
    ).toBe(false);
  });

  it("has typed fields", () => {
    expectTypeOf<PropertyEffect["set"]>().toEqualTypeOf<PropertyName>();
    expectTypeOf<PropertyEffect["on"]>().toEqualTypeOf<"object" | "target" | "here">();
    expectTypeOf<UseRule["minutes"]>().toEqualTypeOf<number>();
  });
});
