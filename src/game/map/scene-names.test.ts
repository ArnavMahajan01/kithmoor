import { describe, expect, it } from "vitest";
import { parseSceneName } from "./scene-names";

describe("scene node names (specs 217 and 219)", () => {
  it("reads markers by kind and parts", () => {
    expect(parseSceneName("zone:well")).toEqual({
      ok: true,
      marker: { kind: "zone", parts: ["well"] },
    });
    expect(parseSceneName("anchor:cottage-mara:2")).toEqual({
      ok: true,
      marker: { kind: "anchor", parts: ["cottage-mara", "2"] },
    });
    expect(parseSceneName("spawn:player-start").ok).toBe(true);
  });

  it("treats anything else as scenery", () => {
    expect(parseSceneName("scenery-chapel")).toEqual({ ok: true, marker: null });
    expect(parseSceneName("__root__")).toEqual({ ok: true, marker: null });
    expect(parseSceneName("zone")).toEqual({ ok: true, marker: null });
  });

  it("refuses a marker name that breaks the rules instead of treating it as scenery", () => {
    for (const name of [
      "zone:well.001",
      "anchor:well",
      "anchor:well:0",
      "zone:Well",
      "slot:farm:x",
      "door:a:b",
    ])
      expect(parseSceneName(name).ok, name).toBe(false);
  });
});
