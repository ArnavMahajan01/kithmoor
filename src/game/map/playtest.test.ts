import { describe, expect, it } from "vitest";
import { draftGroundUrl, playtestManifest } from "./playtest";
const manifest = [{ key: "village-layout", kind: "text" as const, url: "/original.json" }];
describe("dev-only playtest snapshots", () => {
  it("uses a checked draft basename only in development", () => {
    expect(playtestManifest(manifest, "?layout=draft&draft=playtest-123", true)[0]?.url).toBe(
      "/assets/maps/.drafts/playtest-123.layout.json",
    );
    expect(playtestManifest(manifest, "?layout=draft&draft=../../secret", true)).toBe(manifest);
    expect(playtestManifest(manifest, "?layout=draft&draft=playtest-123", false)).toBe(manifest);
  });
  it("serves only the two isolated ground files in dev", () => {
    expect(draftGroundUrl(".drafts/playtest-a.ground/heights.f32", true)).toBe(
      "/assets/maps/.drafts/playtest-a.ground/heights.f32",
    );
    expect(draftGroundUrl(".drafts/playtest-a.ground/../secret", true)).toBeUndefined();
    expect(draftGroundUrl(".drafts/playtest-a.ground/paint.u8", false)).toBeUndefined();
  });
});
