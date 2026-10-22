import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { starterObjects } from "@content/objects";
import { iconFor } from "./item-icons";

it("bundles a real 128px PNG for every starter object", () => {
  for (const object of starterObjects) {
    expect(iconFor(object.id)).toBeTruthy();
    const bytes = readFileSync(`assets/art/icons/${object.id.slice(4)}.png`);
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(128);
    expect(bytes.readUInt32BE(20)).toBe(128);
  }
  expect(iconFor("obj:unknown")).toBeUndefined();
});
