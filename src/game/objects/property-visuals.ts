import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { RenderObject } from "@bridge/render-snapshot";
import type { ObjectLooks } from "@sim/object-look";
import type { GraphicsSettings } from "../graphics-settings";

/** Apply only to a new template's private materials. A different state gets a fresh template, so reverting is exact. O(M + C). */
export function applyPropertyLooks(
  root: TransformNode,
  looks: ObjectLooks | undefined,
  properties: RenderObject["properties"],
): void {
  if (!looks) return;
  const tint = Color3.White();
  if (properties.wet && looks.wet) tint.multiplyInPlace(Color3.FromHexString(looks.wet.tint));
  if (properties.dirty && looks.dirty) tint.multiplyInPlace(Color3.FromHexString(looks.dirty.tint));
  const materials = new Set(root.getChildMeshes().map((mesh) => mesh.material));
  for (const material of materials) {
    if (material instanceof PBRMaterial) {
      material.albedoColor.multiplyInPlace(tint);
      if (properties.wet && looks.wet) material.roughness = looks.wet.roughness;
    } else if (material instanceof StandardMaterial) {
      material.diffuseColor.multiplyInPlace(tint);
      if (properties.wet) {
        material.specularColor.set(0.45, 0.45, 0.45);
        material.specularPower = 64;
      }
    }
    if (
      (material instanceof PBRMaterial || material instanceof StandardMaterial) &&
      properties.lit &&
      looks.lit
    )
      material.emissiveColor = Color3.FromHexString(looks.lit.colour).scale(0.7);
  }
  const children = new Map(root.getDescendants().map((node) => [node.name, node]));
  for (const property of ["open", "broken"] as const) {
    const change = looks[property];
    if (!properties[property] || !change) continue;
    const child = children.get(change.node) as TransformNode | undefined;
    if (!child) continue;
    if (change.hidden !== undefined) child.setEnabled(!change.hidden);
    if (change.rotation) {
      child.rotationQuaternion = null;
      child.rotation.copyFromFloats(...change.rotation);
    }
  }
}

export interface ObjectEffects {
  update(paused: boolean, still: boolean, visible?: boolean): void;
  dispose(): void;
}

/** One short-range light and eight drip particles at most. No light/particle work on Low. O(1). */
export function createObjectEffects(
  root: TransformNode,
  looks: ObjectLooks | undefined,
  properties: RenderObject["properties"],
  settings: GraphicsSettings,
): ObjectEffects {
  const scene = root.getScene();
  let light: PointLight | null = null;
  let drips: ParticleSystem | null = null;
  if (properties.lit && looks?.lit && settings.objectLights) {
    light = new PointLight(`${root.name}:light`, new Vector3(0, 0.3, 0), scene);
    light.parent = root;
    light.diffuse = Color3.FromHexString(looks.lit.colour);
    light.intensity = looks.lit.intensity;
    light.range = looks.lit.range;
  }
  if (properties.wet && looks?.wet && settings.objectParticles) {
    drips = new ParticleSystem(`${root.name}:drips`, 8, scene);
    drips.particleTexture = RawTexture.CreateRGBATexture(
      new Uint8Array([73, 184, 181, 255]),
      1,
      1,
      scene,
      false,
    );
    drips.emitter = root.getAbsolutePosition().clone();
    drips.minEmitBox = new Vector3(-0.12, 0.2, -0.12);
    drips.maxEmitBox = new Vector3(0.12, 0.35, 0.12);
    drips.direction1 = new Vector3(0, -1, 0);
    drips.direction2 = new Vector3(0, -1, 0);
    drips.gravity = new Vector3(0, -2, 0);
    drips.emitRate = 4;
    drips.minSize = 0.015;
    drips.maxSize = 0.025;
    drips.minLifeTime = 0.2;
    drips.maxLifeTime = 0.4;
    drips.color1 = new Color4(0.29, 0.72, 0.71, 0.7);
    drips.color2 = drips.color1.clone();
    drips.colorDead = new Color4(0.29, 0.72, 0.71, 0);
    drips.start();
  }
  return {
    update(paused, still, visible = true) {
      light?.setEnabled(visible && root.isEnabled());
      if (!drips) return;
      root.computeWorldMatrix(true);
      (drips.emitter as Vector3).copyFrom(root.getAbsolutePosition());
      drips.updateSpeed = paused || still ? 0 : 0.01;
      drips.emitRate = paused || still || !visible || !root.isEnabled() ? 0 : 4;
      if (!visible || still) drips.reset();
    },
    dispose() {
      light?.dispose();
      drips?.dispose();
    },
  };
}
