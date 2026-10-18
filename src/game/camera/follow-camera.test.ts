import "@babylonjs/core/Culling/ray";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { createFollowCamera, easeFactor, followDeadzone } from "./follow-camera";

/** Actual camera corner rays, rather than repeating the footprint formula under test. */
function assertInside(scene: Scene, width: number, height: number) {
  const camera = scene.activeCamera!;
  camera.getViewMatrix(true);
  camera.getProjectionMatrix(true);
  for (const x of [0, width])
    for (const y of [0, height]) {
      const ray = scene.createPickingRay(x, y, Matrix.Identity(), camera);
      const point = ray.origin.add(ray.direction.scale(-ray.origin.y / ray.direction.y));
      expect(point.x).toBeGreaterThanOrEqual(-30.001);
      expect(point.x).toBeLessThanOrEqual(30.001);
      expect(point.z).toBeGreaterThanOrEqual(-25.001);
      expect(point.z).toBeLessThanOrEqual(25.001);
    }
}

describe("follow camera (226)", () => {
  it.each([
    [1280, 720],
    [540, 960],
    [2400, 600],
  ])("keeps corner rays inside at every edge and zoom (%s x %s)", (width, height) => {
    for (const north of [
      new Vector3(0, 0, 1),
      new Vector3(0, 0, -1),
      new Vector3(1, 0, 1).normalize(),
    ]) {
      const engine = new NullEngine({
        renderWidth: width,
        renderHeight: height,
        textureSize: 512,
        deterministicLockstep: false,
        lockstepMaxSteps: 4,
      });
      const scene = new Scene(engine);
      let target = Vector3.Zero();
      const follow = createFollowCamera(scene, {
        bounds: { min: new Vector3(-30, 0, -25), max: new Vector3(30, 0, 25), north },
        target: () => target,
        reducedMotion: false,
      });
      scene.activeCamera = follow.camera;
      for (let step = 0; step < 3; step += 1) {
        for (const x of [-100, 0, 100])
          for (const z of [-100, 0, 100]) {
            target = new Vector3(x, 0, z);
            follow.update(0.1);
            assertInside(scene, width, height);
            follow.update(10);
            assertInside(scene, width, height);
          }
        follow.zoom(1);
      }
      follow.dispose();
      expect(scene.cameras).toHaveLength(0);
      expect(scene.onBeforeRenderObservable.hasObservers()).toBe(false);
      scene.dispose();
      engine.dispose();
    }
  });
  it("holds a deadzone, eases independent of frame rate, and switches instantly under reduced motion", () => {
    expect(followDeadzone(Vector3.Zero(), new Vector3(1, 0, 0)).x).toBe(0);
    expect(followDeadzone(Vector3.Zero(), new Vector3(5, 0, 0)).x).toBe(3.5);
    expect(1 - easeFactor(0.1, false)).toBeCloseTo((1 - easeFactor(0.05, false)) ** 2);
    expect(easeFactor(0, true)).toBe(1);
  });
});
