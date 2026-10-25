// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { bindPerformanceOverlay } from "./performance-overlay";

it("toggles actual instrumentation, updates worker values, and releases observers and DOM", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  new FreeCamera("test", new Vector3(0, 0, -5), scene);
  let now = 0,
    waiting = 1;
  const spy = vi.spyOn(performance, "now").mockImplementation(() => now);
  const baseline = scene.onAfterRenderObservable.observers.length;
  const stop = bindPerformanceOverlay(scene, () => ({
    queued: { player: 0, near: waiting, far: 2, background: 0 },
    inFlight: 1,
    averageLatencyMs: 1200,
    callsThisHour: 7,
    hourBudget: 60,
    fallbacks: 2,
  }));
  const key = () =>
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F3", cancelable: true }));
  const node = document.querySelector<HTMLElement>("[data-performance-overlay]")!;
  try {
    expect(node.hidden).toBe(true);
    key();
    expect(node.hidden).toBe(false);
    expect(scene.onAfterRenderObservable.observers.length).toBeGreaterThan(baseline);
    expect(node.textContent).toContain("near 1");
    waiting = 4;
    now = 300;
    scene.render();
    expect(node.textContent).toContain("near 4");
    expect(node.textContent).toContain("Calls this hour 7 / 60 · Fallbacks 2");
    key();
    expect(node.hidden).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(scene.onAfterRenderObservable.observers.length).toBe(baseline);
    key();
    stop();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.querySelector("[data-performance-overlay]")).toBeNull();
    expect(scene.onAfterRenderObservable.observers.length).toBe(baseline);
  } finally {
    stop();
    spy.mockRestore();
    scene.dispose();
    engine.dispose();
  }
});
