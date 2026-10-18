import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { Material } from "@babylonjs/core/Materials/material";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";

/** GPU-only bend, anchored at the ground. Cloned plant materials keep buildings rigid. */
export class WindPlugin extends MaterialPluginBase {
  private readonly clock: () => number;
  private readonly strength: number;
  constructor(material: Material, clock: () => number, strength: number) {
    super(material, "village-wind", 200, {}, true, true);
    this.clock = clock;
    this.strength = strength;
  }
  getUniforms() {
    return {
      ubo: [
        { name: "windTime", size: 1, type: "float" },
        { name: "windStrength", size: 1, type: "float" },
      ],
      vertex: "uniform float windTime;\nuniform float windStrength;",
    };
  }
  bindForSubMesh(buffer: UniformBuffer) {
    buffer.updateFloat("windTime", this.clock());
    buffer.updateFloat("windStrength", this.strength);
  }
  getCustomCode(type: string) {
    return type === "vertex"
      ? {
          CUSTOM_VERTEX_UPDATE_POSITION: `
      float phase = 0.0;
      #ifdef INSTANCES
      phase = world3.x * 0.21 + world3.z * 0.17;
      #endif
      float bend = max(0.0, positionUpdated.y) * windStrength;
      positionUpdated.x += sin(windTime * 1.4 + phase + positionUpdated.y * 0.6) * bend;
      positionUpdated.z += cos(windTime * 1.1 + phase) * bend * 0.35;
    `,
        }
      : null;
  }
}
