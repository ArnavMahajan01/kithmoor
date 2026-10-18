import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { graphicsSettings, GRAPHICS_PRESETS } from "../graphics-settings";
import { addLook, BLOOM, GRADE, TILT_SHIFT } from "./post-processing";

function setup() {
  const scene = new Scene(new NullEngine());
  scene.clearColor = new Color4(0.75, 0.89, 0.96, 1);
  const camera = new TargetCamera("c", new Vector3(0, 80, 70), scene);
  return { scene, camera };
}

const pipelines = (scene: Scene) =>
  scene.postProcessRenderPipelineManager.supportedPipelines.map((p) => p.name);

describe("the look: grade, bloom, tilt-shift, contact shadows (spec 220)", () => {
  it("adds nothing on Low", () => {
    const { scene, camera } = setup();
    const look = addLook(scene, camera, GRAPHICS_PRESETS.low, 100);
    expect(pipelines(scene)).toEqual([]);
    expect(scene.clearColor.r).toBeCloseTo(0.75);
    look.dispose();
    scene.dispose();
  });

  it("on Medium: grade, bloom and a tilt-shift focused on the village; the sky handed over in linear space", () => {
    const { scene, camera } = setup();
    const look = addLook(scene, camera, graphicsSettings("medium"), 110);
    expect(pipelines(scene)).toEqual(["look"]);
    const pipeline = scene.postProcessRenderPipelineManager
      .supportedPipelines[0] as DefaultRenderingPipeline;
    expect(pipeline.bloomEnabled).toBe(true);
    expect(pipeline.bloomThreshold).toBe(BLOOM.threshold);
    expect(pipeline.depthOfFieldEnabled).toBe(true);
    expect(pipeline.depthOfField.focusDistance).toBe(110_000);
    look.setFocus(26);
    expect(pipeline.depthOfField.focusDistance).toBe(26_000);
    expect(pipeline.depthOfField.fStop).toBe(TILT_SHIFT.fStop);
    expect(pipeline.imageProcessing.colorCurves?.globalSaturation).toBe(GRADE.saturation);
    expect(scene.clearColor.r).toBeLessThan(0.75); // linear space is darker than gamma
    look.dispose();
    expect(pipelines(scene)).toEqual([]);
    expect(scene.clearColor.r).toBeCloseTo(0.75);
    scene.dispose();
  });

  it("adds contact shadows (SSAO) only when the setting is on (High)", () => {
    const { scene, camera } = setup();
    const look = addLook(scene, camera, graphicsSettings("high"), 110);
    expect(pipelines(scene).sort()).toEqual(["contact-shadows", "look"]);
    look.dispose();
    expect(pipelines(scene)).toEqual([]);
    scene.dispose();
  });
});
