// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { enableFrameArt, FRAME_ART_CLASS } from "./frame-art";

// happy-dom does not load images, so the test plays the browser: it fires `load` or `error` on the probe image.
type ProbeImage = { onload: (() => void) | null; onerror: (() => void) | null; src: string };
const probes: ProbeImage[] = [];
const RealImage = globalThis.Image;
class FakeImage implements ProbeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
  constructor() {
    probes.push(this);
  }
}

afterEach(() => {
  probes.length = 0;
  globalThis.Image = RealImage;
});

describe("enableFrameArt", () => {
  it("adds ui-art once the art has loaded, and not before", () => {
    globalThis.Image = FakeImage as unknown as typeof Image;
    const root = document.createElement("div");
    enableFrameArt(root, "frame.svg");
    expect(probes[0]?.src).toBe("frame.svg");
    expect(root.classList.contains(FRAME_ART_CLASS)).toBe(false);
    probes[0]?.onload?.();
    expect(root.classList.contains(FRAME_ART_CLASS)).toBe(true);
  });

  it("leaves the plain frames when the art is missing", () => {
    globalThis.Image = FakeImage as unknown as typeof Image;
    const root = document.createElement("div");
    enableFrameArt(root, "missing.svg");
    probes[0]?.onerror?.();
    expect(root.classList.contains(FRAME_ART_CLASS)).toBe(false);
  });

  it("can be cancelled", () => {
    globalThis.Image = FakeImage as unknown as typeof Image;
    const root = document.createElement("div");
    const cancel = enableFrameArt(root, "frame.svg");
    cancel();
    expect(probes[0]?.onload).toBeNull();
  });
});
