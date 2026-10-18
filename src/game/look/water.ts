import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";

/** Lit stylised ripples, without reflection render targets or downloaded textures. */
export class WaterPlugin extends MaterialPluginBase {
  private readonly clock: () => number;
  private readonly round: boolean;
  constructor(material: PBRMaterial, clock: () => number, round = false) {
    super(material, "village-water", 210, {}, true, true);
    this.clock = clock;
    this.round = round;
  }
  getUniforms() {
    return {
      ubo: [
        { name: "waterTime", size: 1, type: "float" },
        { name: "waterRound", size: 1, type: "float" },
      ],
      fragment: "uniform float waterTime;\nuniform float waterRound;",
    };
  }
  bindForSubMesh(buffer: UniformBuffer) {
    buffer.updateFloat("waterTime", this.clock());
    buffer.updateFloat("waterRound", this.round ? 1 : 0);
  }
  getAttributes(attributes: string[]) {
    attributes.push("waterEdge");
  }
  getCustomCode(type: string) {
    if (type === "vertex")
      return {
        CUSTOM_VERTEX_DEFINITIONS: "attribute vec2 waterEdge; varying vec2 waterBankUV;",
        CUSTOM_VERTEX_MAIN_BEGIN: "waterBankUV = waterEdge;",
      };
    return type === "fragment"
      ? {
          CUSTOM_FRAGMENT_DEFINITIONS: "varying vec2 waterBankUV;",
          CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
      float wave = sin(vPositionW.x * 3.0 + vPositionW.z * 4.8 - waterTime * 1.1);
      float crossWave = sin(vPositionW.x * 6.3 - vPositionW.z * 2.1 + waterTime * 0.7);
      float ripple = smoothstep(0.65, 0.94, wave * 0.65 + crossWave * 0.35);
      surfaceAlbedo = mix(surfaceAlbedo * 0.88, vec3(0.34, 0.78, 0.84), ripple * 0.38);
      float edgeDistance = waterRound > 0.5 ? (1.0 - length(waterBankUV - 0.5) * 2.0) * 0.5 : min(waterBankUV.x, 1.0 - waterBankUV.x);
      float bank = 1.0 - smoothstep(0.0, 0.07, edgeDistance);
      surfaceAlbedo = mix(surfaceAlbedo, vec3(0.61, 0.86, 0.80), bank * 0.45);
    `,
        }
      : null;
  }
}
