// Every switchable rendering cost in one typed object (spec 210). The villagers' model may run on the player's own GPU,
// so each heavy effect reads its level from here and can be turned down or off. The settings phase (26) will let the
// player choose; until then the game uses one preset's constants. A new heavy effect gets a setting here first.

export type ShadowQuality = "off" | "low" | "medium" | "high";
export type GraphicsPreset = "low" | "medium" | "high";
export type TerrainTextureQuality = "off" | "2048" | "4096";

export interface GraphicsSettings {
  readonly objectLights: boolean;
  readonly objectParticles: boolean;
  /** Locally bundled terrain albedo/normal maps, selected before loading textures. */
  readonly terrainTextures: TerrainTextureQuality;
  /** Decorative hills beyond the playable map. */
  readonly landscape: boolean;
  /** Shadow map size and filtering (spec 220). "off" means no shadow generator at all. */
  readonly shadows: ShadowQuality;
  /** Fraction of the full grass and flower cover drawn, 0 to 1 (spec 227). */
  readonly grassDensity: number;
  /** Thin-instanced wind grass (227), absent on Low. */
  readonly windGrass: boolean;
  /** The default rendering pipeline (bloom, tilt-shift, colour grading; spec 220). */
  readonly postProcessing: boolean;
  /** Screen-space ambient occlusion: contact shadows where things meet the ground (spec 220). The costliest effect. */
  readonly ambientOcclusion: boolean;
  /** Render resolution as a fraction of the window's pixels, 0.25 to 1. Lower is blurrier and cheaper. */
  readonly renderScale: number;
}

export const GRAPHICS_PRESETS: Readonly<Record<GraphicsPreset, GraphicsSettings>> = {
  low: {
    objectLights: false,
    objectParticles: false,
    terrainTextures: "off",
    landscape: false,
    shadows: "off",
    grassDensity: 0.25,
    windGrass: false,
    postProcessing: false,
    ambientOcclusion: false,
    renderScale: 0.75,
  },
  medium: {
    objectLights: true,
    objectParticles: true,
    terrainTextures: "2048",
    landscape: true,
    shadows: "medium",
    grassDensity: 0.6,
    windGrass: true,
    postProcessing: true,
    ambientOcclusion: false,
    renderScale: 1,
  },
  high: {
    objectLights: true,
    objectParticles: true,
    terrainTextures: "4096",
    landscape: true,
    shadows: "high",
    grassDensity: 1,
    windGrass: true,
    postProcessing: true,
    ambientOcclusion: true,
    renderScale: 1,
  },
};

export const DEFAULT_GRAPHICS_PRESET: GraphicsPreset = "medium";

export const MIN_RENDER_SCALE = 0.25;

/** Keeps a render scale inside 0.25–1; anything that isn't a finite number gives 1. */
export function clampRenderScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Math.min(1, Math.max(MIN_RENDER_SCALE, scale));
}

/**
 * The settings the game starts with: a preset, with the render scale optionally overridden. In dev, `?graphics=low`
 * and `?scale=0.5` in the page URL choose them (read by `main.ts`), so a cost can be compared without a settings menu.
 */
export function graphicsSettings(
  preset: GraphicsPreset = DEFAULT_GRAPHICS_PRESET,
  renderScale?: number,
): GraphicsSettings {
  const base = GRAPHICS_PRESETS[preset];
  return renderScale === undefined ? base : { ...base, renderScale: clampRenderScale(renderScale) };
}

/** Reads `?graphics=` and `?scale=` from a URL query string; unknown or missing values are left out. */
export function graphicsFromQuery(search: string): GraphicsSettings {
  const params = new URLSearchParams(search);
  const preset = params.get("graphics");
  const scale = params.get("scale");
  return graphicsSettings(
    preset === "low" || preset === "medium" || preset === "high" ? preset : undefined,
    scale === null ? undefined : Number(scale),
  );
}

/** A player's preset, with explicit development URL overrides taking precedence. */
export function graphicsForPreferences(preset: GraphicsPreset, search = ""): GraphicsSettings {
  const params = new URLSearchParams(search);
  const override = params.get("graphics");
  const chosen =
    override === "low" || override === "medium" || override === "high" ? override : preset;
  const scale = params.get("scale");
  return graphicsSettings(chosen, scale === null ? undefined : Number(scale));
}
