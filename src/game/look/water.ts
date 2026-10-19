import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";

/** Flowing normal detail, shallow banks and broken foam, lit by the existing PBR sun. */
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
      vec2 riverUV = waterRound > 0.5 ? vPositionW.xz : vec2(waterBankUV.x * 6.0, waterBankUV.y);
      float flow = riverUV.y * 5.3 - waterTime * 1.5;
      float wave = sin(flow + sin(riverUV.x * 2.2) * 1.8);
      float crossWave = sin(riverUV.x * 8.1 + riverUV.y * 3.7 + waterTime * 0.8);
      float fineWave = sin(riverUV.x * 21.0 - riverUV.y * 16.0 + waterTime * 2.1);
      normalW = normalize(normalW + vec3(crossWave * 0.10 + fineWave * 0.035,
        0.0, wave * 0.13 + fineWave * 0.025));
      float edgeDistance = waterRound > 0.5 ? (1.0 - length(waterBankUV - 0.5) * 2.0) * 0.5 : min(waterBankUV.x, 1.0 - waterBankUV.x);
      float shallow = 1.0 - smoothstep(0.0, 0.24, edgeDistance);
      vec3 deepColour = vec3(0.025, 0.15, 0.19);
      vec3 shallowColour = vec3(0.12, 0.35, 0.28);
      surfaceAlbedo = mix(deepColour, shallowColour, shallow * 0.85);
      float fresnel = pow(1.0 - max(0.0, dot(normalW, viewDirectionW)), 4.0);
      surfaceAlbedo = mix(surfaceAlbedo, vec3(0.32, 0.52, 0.58), fresnel * 0.55);
      float crest = smoothstep(0.86, 0.99, wave * 0.7 + crossWave * 0.3);
      float broken = smoothstep(-0.2, 0.65, sin(riverUV.y * 9.0 - waterTime) * sin(riverUV.x * 7.0));
      float bankFoam = (1.0 - smoothstep(0.10, 0.14, edgeDistance)) * broken;
      surfaceAlbedo = mix(surfaceAlbedo, vec3(0.66, 0.81, 0.73),
        clamp(bankFoam * 0.7 + crest * broken * 0.13, 0.0, 0.8));
    `,
        }
      : null;
  }
}
