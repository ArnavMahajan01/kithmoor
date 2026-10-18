import "@babylonjs/core/Rendering/depthRendererSceneComponent";
import "@babylonjs/core/Rendering/geometryBufferRendererSceneComponent";
import "@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import { ColorCurves } from "@babylonjs/core/Materials/colorCurves";
import { DepthOfFieldEffectBlurLevel } from "@babylonjs/core/PostProcesses/depthOfFieldEffect";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { SSAO2RenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/ssao2RenderingPipeline";
import type { Scene } from "@babylonjs/core/scene";
import type { GraphicsSettings } from "../graphics-settings";

// The rest of the look (spec 220): a colour grade (a little saturation and warmth, lifted blacks), bloom only on
// bright highlights, a depth-of-field band that blurs the top and bottom of the frame so the village reads as a
// miniature (tilt-shift), and ambient occlusion on High only. Each follows `graphics-settings.ts`; with post-processing
// off the scene keeps its plain tone mapping (src/game/config.ts).

export const GRADE = {
  /** -100 to 100. */
  saturation: 8,
  /** Hue angle the grade leans towards (degrees; about 40 is warm orange) and how strongly (0-100). */
  warmHue: 40,
  warmth: 8,
  /** Lifts the darkest tones so shadows never crush to black (-100 to 100). */
  liftBlacks: 12,
} as const;

export const BLOOM = { threshold: 0.82, weight: 0.18, kernel: 48, scale: 0.5 } as const;

/**
 * The tilt-shift band: sharp around the focus distance, blurring away from it. The overview camera is about 110 m
 * away, so it takes a very long lens and a wide aperture before anything blurs (tuned by eye, 220 record).
 */
export const TILT_SHIFT = { fStop: 0.5, focalLength: 1200 } as const;

export interface Look {
  setFocus(metres: number): void;
  setNight(amount: number): void;
  dispose(): void;
}

/**
 * Adds the post-processing the settings ask for to `camera`. `focusMetres` is the distance from the camera to what
 * should be sharp. The follow camera calls setFocus when zoom changes (226).
 */
export function addLook(
  scene: Scene,
  camera: Camera,
  settings: GraphicsSettings,
  focusMetres: number,
): Look {
  const parts: { dispose(): void }[] = [];
  let night: ((amount: number) => void) | undefined;
  let focus: ((metres: number) => void) | undefined;

  if (settings.ambientOcclusion) {
    const ssao = new SSAO2RenderingPipeline(
      "contact-shadows",
      scene,
      { ssaoRatio: 0.5, blurRatio: 0.5 },
      [camera],
    );
    ssao.radius = 1.5;
    ssao.totalStrength = 0.9;
    ssao.samples = 16;
    ssao.maxZ = 400;
    parts.push(ssao);
  }

  if (settings.postProcessing) {
    // The pipeline renders in linear colour and converts to the screen's gamma at the end, so the sky (the clear
    // colour, given in gamma space) must be handed over in linear space or it comes out washed out.
    const sky = scene.clearColor.clone();
    scene.clearColor = sky.toLinearSpace();
    parts.push({ dispose: () => (scene.clearColor = sky) });
    const pipeline = new DefaultRenderingPipeline("look", true, scene, [camera]);
    pipeline.samples = 4;

    pipeline.imageProcessingEnabled = true;
    const curves = new ColorCurves();
    curves.globalSaturation = GRADE.saturation;
    curves.globalHue = GRADE.warmHue;
    curves.globalDensity = GRADE.warmth;
    curves.shadowsExposure = GRADE.liftBlacks;
    pipeline.imageProcessing.colorCurvesEnabled = true;
    pipeline.imageProcessing.colorCurves = curves;
    night = (amount) => {
      curves.globalHue = amount > 0.5 ? 220 : GRADE.warmHue;
      curves.globalDensity =
        amount > 0.5 ? 65 * (amount - 0.5) * 2 : GRADE.warmth * (1 - amount * 2);
      curves.globalSaturation = GRADE.saturation - amount * 65;
    };

    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = BLOOM.threshold;
    pipeline.bloomWeight = BLOOM.weight;
    pipeline.bloomKernel = BLOOM.kernel;
    pipeline.bloomScale = BLOOM.scale;

    pipeline.depthOfFieldEnabled = true;
    pipeline.depthOfFieldBlurLevel = DepthOfFieldEffectBlurLevel.Medium;
    focus = (metres) => {
      pipeline.depthOfField.focusDistance = metres * 1000;
      // Keep the same miniature band when the follow camera is much closer than the old 110 m overview.
      pipeline.depthOfField.focalLength = (TILT_SHIFT.focalLength * metres) / 110;
    };
    focus(focusMetres);
    pipeline.depthOfField.fStop = TILT_SHIFT.fStop;

    // Depth of field turns on the scene's depth renderer, which disposing the pipeline leaves running.
    parts.push({ dispose: () => scene.disableDepthRenderer(camera) });
    parts.push(pipeline);
  }

  return {
    setNight(amount) {
      night?.(amount);
    },
    setFocus(metres) {
      focus?.(metres);
    },
    dispose() {
      for (const part of parts.reverse()) part.dispose();
    },
  };
}
