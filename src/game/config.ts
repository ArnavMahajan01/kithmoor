import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import { clampRenderScale, type GraphicsSettings } from "./graphics-settings";

// How the game renders, in one place (spec 210). Colours come from the Meadow palette in `context/ui-context.md`.

export type ToneMapping = "standard" | "aces" | "neutral";

export interface RenderConfig {
  /** What shows where nothing is drawn: the Meadow sky fill. */
  readonly clearColor: string;
  /** Multisample antialiasing on the canvas. Fixed when the engine is created. */
  readonly antialias: boolean;
  /** Frames per second at most, or null for the display's own rate. */
  readonly maxFps: number | null;
  readonly toneMapping: ToneMapping;
  /** Image brightness before tone mapping; 1 is neutral. */
  readonly exposure: number;
  readonly contrast: number;
}

export const RENDER_CONFIG: RenderConfig = {
  clearColor: "#bfe3f5",
  antialias: true,
  maxFps: null,
  // Khronos PBR Neutral keeps base colours true (ACES greyed the sky blue and dulled the palette once post-processing
  // tone-maps the whole frame, spec 220).
  toneMapping: "neutral",
  exposure: 1,
  contrast: 1.1,
};

const TONE_MAPPING: Readonly<Record<ToneMapping, number>> = {
  standard: ImageProcessingConfiguration.TONEMAPPING_STANDARD,
  aces: ImageProcessingConfiguration.TONEMAPPING_ACES,
  neutral: ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL,
};

/** A `#rrggbb` colour as an opaque `Color4` in gamma space (what `scene.clearColor` expects). */
export function colorFromHex(hex: string): Color4 {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const value = parseInt(match[1], 16);
  return new Color4(
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
    1,
  );
}

/**
 * Render resolution: the canvas keeps the window's size and the engine draws `renderScale` of its pixels, which the
 * browser scales up. Babylon's hardware scaling level is the inverse (2 draws half the pixels in each direction).
 */
export function applyRenderScale(engine: AbstractEngine, settings: GraphicsSettings): void {
  engine.setHardwareScalingLevel(1 / clampRenderScale(settings.renderScale));
}

/** The engine-wide settings: render scale and frame cap. */
export function configureEngine(
  engine: AbstractEngine,
  settings: GraphicsSettings,
  config: RenderConfig = RENDER_CONFIG,
): void {
  applyRenderScale(engine, settings);
  engine.maxFPS = config.maxFps ?? undefined;
}

/** The per-scene settings: clear colour and the image-processing step (tone mapping, exposure, contrast). */
export function configureScene(scene: Scene, config: RenderConfig = RENDER_CONFIG): void {
  scene.clearColor = colorFromHex(config.clearColor);
  const processing = scene.imageProcessingConfiguration;
  processing.toneMappingEnabled = true;
  processing.toneMappingType = TONE_MAPPING[config.toneMapping];
  processing.exposure = config.exposure;
  processing.contrast = config.contrast;
}
