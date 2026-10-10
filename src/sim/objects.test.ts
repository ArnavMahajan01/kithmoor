import { describe, expect, expectTypeOf, it } from "vitest";
import type { ObjectId } from "@shared/ids";
import type { PropertyName } from "./properties";
import { isContainer, ObjectSchema, type WorldObject } from "./objects";

const rope = {
  id: "obj:rope",
  name: "Rope",
  description: "A coil of rough hemp rope.",
  tags: ["tool"],
  properties: { tieable: true, length_m: 3 },
};

const issues = (input: unknown) =>
  ObjectSchema.safeParse(input).error?.issues.map((issue) => issue.message) ?? [];

describe("ObjectSchema", () => {
  it("accepts a valid object", () => {
    expect(ObjectSchema.safeParse(rope).data).toEqual(rope);
  });

  it("accepts an object with no properties", () => {
    expect(ObjectSchema.safeParse({ ...rope, properties: {} }).success).toBe(true);
  });

  it("rejects wet: 3 because wet is a flag", () => {
    expect(issues({ ...rope, properties: { wet: 3 } })).toEqual([
      "wet is a flag and needs a boolean, got 3",
    ]);
  });

  it("rejects a flag value on a number property", () => {
    expect(issues({ ...rope, properties: { length_m: true } })).toEqual([
      "length_m is a number and needs a number, got true",
    ]);
  });

  it("rejects property names outside the vocabulary", () => {
    expect(ObjectSchema.safeParse({ ...rope, properties: { shiny: true } }).success).toBe(false);
  });

  it("rejects a bad id, blank text, and unknown keys", () => {
    expect(ObjectSchema.safeParse({ ...rope, id: "loc:rope" }).success).toBe(false);
    expect(ObjectSchema.safeParse({ ...rope, name: " " }).success).toBe(false);
    expect(ObjectSchema.safeParse({ ...rope, location: "loc:square" }).success).toBe(false);
  });

  it("types ids and properties", () => {
    expectTypeOf<WorldObject["id"]>().toEqualTypeOf<ObjectId>();
    expectTypeOf<WorldObject["properties"]>().toEqualTypeOf<
      Partial<Record<PropertyName, boolean | number>>
    >();
  });
});

describe("containers", () => {
  const box = { ...rope, id: "obj:box", name: "Box", tags: ["container"], properties: {} };

  it("allows capacity on a container", () => {
    const parsed = ObjectSchema.parse({ ...box, capacity: 4 });
    expect(parsed.capacity).toBe(4);
    expect(isContainer(parsed)).toBe(true);
  });

  it("rejects capacity without the container tag", () => {
    expect(issues({ ...rope, capacity: 4 })).toEqual(['capacity needs the "container" tag']);
  });

  it("rejects a capacity that isn't a positive whole number", () => {
    expect(ObjectSchema.safeParse({ ...box, capacity: 0 }).success).toBe(false);
    expect(ObjectSchema.safeParse({ ...box, capacity: 1.5 }).success).toBe(false);
  });

  it("treats objects without the tag as non-containers", () => {
    expect(isContainer(ObjectSchema.parse(rope))).toBe(false);
  });
});

describe("object aliases", () => {
  it("are optional other names for the object", () => {
    expect(ObjectSchema.safeParse(rope).success).toBe(true);
    expect(ObjectSchema.safeParse({ ...rope, aliases: ["cord"] }).data).toMatchObject({
      aliases: ["cord"],
    });
  });

  it("must be non-blank text", () => {
    expect(ObjectSchema.safeParse({ ...rope, aliases: [" "] }).success).toBe(false);
  });
});
