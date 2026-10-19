import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { Scene } from "@babylonjs/core/scene";
import type { TerrainTextureQuality } from "../graphics-settings";

// Explicit URLs keep production assets hashed and local, including the optional 4K tier.
const maps = import.meta.glob<string>("../../../assets/art/terrain/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const layers = ["leafy_grass", "grass_path_3", "grassy_cobblestone"] as const;

/** Paint-weighted photographic detail in world metres; retains PBR sun, shadows and vertex tint. */
export class TerrainPlugin extends MaterialPluginBase {
  private readonly textures: Texture[];

  constructor(material: PBRMaterial, scene: Scene, quality: Exclude<TerrainTextureQuality, "off">) {
    super(material, "village-terrain", 220, {}, true, true);
    this.textures = layers.flatMap((asset) =>
      ["diff", "nor_gl"].map((kind) => {
        const path = `../../../assets/art/terrain/${asset}_${kind}_${quality}.webp`;
        const texture = new Texture(
          maps[path]!,
          scene,
          false,
          false,
          Texture.TRILINEAR_SAMPLINGMODE,
        );
        texture.name = `terrain:${asset}:${kind}:${quality}`;
        texture.gammaSpace = kind === "diff";
        texture.anisotropicFilteringLevel = 8;
        return texture;
      }),
    );
  }

  isReadyForSubMesh(): boolean {
    return this.textures.every((texture) => texture.isReady());
  }

  getAttributes(attributes: string[]): void {
    attributes.push("terrainBlend");
  }

  getSamplers(samplers: string[]): void {
    for (let i = 0; i < 6; i += 1) samplers.push(`terrainMap${i}`);
  }

  getActiveTextures(textures: BaseTexture[]): void {
    textures.push(...this.textures);
  }

  bindForSubMesh(buffer: UniformBuffer): void {
    for (let i = 0; i < this.textures.length; i += 1)
      buffer.setTexture(`terrainMap${i}`, this.textures[i]!);
  }

  getCustomCode(type: string) {
    if (type === "vertex")
      return {
        CUSTOM_VERTEX_DEFINITIONS: "attribute vec3 terrainBlend; varying vec3 terrainWeights;",
        CUSTOM_VERTEX_MAIN_BEGIN: "terrainWeights = terrainBlend;",
      };
    if (type !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        varying vec3 terrainWeights;
        uniform sampler2D terrainMap0;
        uniform sampler2D terrainMap1;
        uniform sampler2D terrainMap2;
        uniform sampler2D terrainMap3;
        uniform sampler2D terrainMap4;
        uniform sampler2D terrainMap5;
        float terrainNoise(vec2 p) {
          vec2 cell = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          vec4 h = fract(sin(vec4(dot(cell, vec2(127.1, 311.7)),
            dot(cell + vec2(1., 0.), vec2(127.1, 311.7)),
            dot(cell + vec2(0., 1.), vec2(127.1, 311.7)),
            dot(cell + vec2(1., 1.), vec2(127.1, 311.7)))) * 43758.5453);
          return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
        }
      `,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
        vec2 groundUV = vPositionW.xz;
        vec3 weights = max(terrainWeights, vec3(0.0));
        weights /= max(dot(weights, vec3(1.0)), 0.0001);
        vec2 secondUV = mat2(0.8, -0.6, 0.6, 0.8) * groundUV * 0.37 + vec2(0.31, 0.72);
        vec3 grassPhoto = pow(mix(texture2D(terrainMap0, groundUV * 0.5).rgb,
          texture2D(terrainMap0, secondUV).rgb, 0.25), vec3(2.2));
        vec3 dirtPhoto = pow(mix(texture2D(terrainMap2, groundUV).rgb,
          texture2D(terrainMap2, secondUV).rgb, 0.3), vec3(2.2));
        vec3 stonePhoto = pow(texture2D(terrainMap4, groundUV * 0.5).rgb, vec3(2.2));
        vec3 photo = grassPhoto * weights.x + dirtPhoto * weights.y + stonePhoto * weights.z;
        float grain = dot(photo, vec3(0.2126, 0.7152, 0.0722));
        float macro = mix(0.83, 1.13, terrainNoise(groundUV * 0.13));
        // Grass keeps its authored Meadow hue; soil and stone retain more of the photograph.
        float photoWeight = mix(0.62, 0.20, weights.x);
        surfaceAlbedo = mix(surfaceAlbedo * (0.65 + grain * 2.4), photo, photoWeight) * macro;
        vec3 grassNormal = texture2D(terrainMap1, groundUV * 0.5).xyz * 2.0 - 1.0;
        vec3 dirtNormal = texture2D(terrainMap3, groundUV).xyz * 2.0 - 1.0;
        vec3 stoneNormal = texture2D(terrainMap5, groundUV * 0.5).xyz * 2.0 - 1.0;
        vec3 detailNormal = grassNormal * weights.x + dirtNormal * weights.y + stoneNormal * weights.z;
        normalW = normalize(normalW + vec3(detailNormal.x, 0.0, -detailNormal.y) * 0.32);
      `,
    };
  }
}
