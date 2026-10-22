import { describe, expect, it } from "vitest";
import { starterObjects } from "@content/objects";
import { ObjectSchema } from "./objects";
import { ObjectLooksSchema } from "./object-look";

describe("object model content", () => {
  it("validates every starter model and its reversible property looks", () => {
    for (const object of starterObjects) {
      expect(ObjectSchema.safeParse(object).success).toBe(true);
      expect(object.modelKey).toMatch(/^item-/);
    }
  });
  it("rejects unknown properties, invalid colours and invalid effects", () => {
    expect(ObjectLooksSchema.safeParse({ sharp: {} }).success).toBe(false);
    expect(ObjectLooksSchema.safeParse({ wet: { tint: "red", roughness: 2 } }).success).toBe(false);
    expect(
      ObjectLooksSchema.safeParse({ lit: { colour: "#ffbf3c", intensity: -1, range: 3 } }).success,
    ).toBe(false);
  });
});
