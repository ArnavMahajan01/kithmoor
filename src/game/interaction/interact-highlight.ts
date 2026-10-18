import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { Interactable } from "./player-interaction";

export interface InteractHighlight {
  readonly marker: Mesh;
  update(dtSeconds: number, selected: Interactable | null): void;
  dispose(): void;
}

/** One small emissive marker, O(1) per frame. No extra light, outline pass, shadow caster or tooltip. */
export function createInteractHighlight(
  scene: Scene,
  reducedMotion: () => boolean,
): InteractHighlight {
  const marker = CreateSphere("interact-marker", { diameter: 0.18, segments: 4 }, scene);
  const material = new StandardMaterial("interact-marker", scene);
  material.diffuseColor = Color3.FromHexString("#ffbf3c");
  material.emissiveColor = material.diffuseColor;
  material.disableLighting = true;
  material.alpha = 0.9;
  marker.material = material;
  marker.isPickable = false;
  marker.setEnabled(false);
  let time = 0;
  return {
    marker,
    update(dtSeconds, selected) {
      marker.setEnabled(selected !== null);
      if (!selected) return;
      time += Math.max(0, dtSeconds);
      marker.position.copyFrom(selected.markerPosition?.() ?? selected.position());
      if (!selected.markerPosition) marker.position.y += selected.kind === "npc" ? 1.9 : 0.4;
      marker.position.y += reducedMotion() ? 0 : Math.sin(time * 4) * 0.06;
    },
    dispose() {
      marker.dispose();
      material.dispose();
    },
  };
}
