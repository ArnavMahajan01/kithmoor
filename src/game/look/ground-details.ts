import "@babylonjs/core/Meshes/thinInstanceMesh";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import { groundHeightAt, type GroundData } from "../map/ground";
import type { LayoutGround, LayoutPath, LayoutWater } from "../map/layout";
import { insidePolygon, polylineDistance } from "../map/terrain-features";

/** Small road grit and riverbank stones, sunk into effective ground; decoration never enters navigation.
 * Time O(samples × water segments), space O(samples). No per-frame CPU work.
 */
export function addGroundDetails(
  scene: Scene,
  ground: { descriptor: LayoutGround; data: GroundData },
  paths: readonly LayoutPath[],
  water: readonly LayoutWater[],
  density: number,
): Mesh | null {
  if (density <= 0) return null;
  let seed = 419;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const matrices: number[] = [],
    tints: number[] = [];
  const stone = (x: number, z: number, size: number) => {
    const y = groundHeightAt(ground.descriptor, ground.data, x, z);
    Matrix.Compose(
      new Vector3(size, size * (0.35 + random() * 0.25), size * 0.85),
      Quaternion.RotationYawPitchRoll(random() * Math.PI, 0, random() * 0.2),
      new Vector3(x, y + size * 0.06, z),
    ).copyToArray(matrices, matrices.length);
    const tone = 0.65 + random() * 0.35;
    tints.push(tone, tone * 0.97, tone * 0.86, 1);
  };
  for (const path of paths)
    for (let k = 0; k + 1 < path.points.length; k += 1) {
      const [ax, az] = path.points[k]!,
        [bx, bz] = path.points[k + 1]!;
      const length = Math.hypot(bx - ax, bz - az),
        ux = (bx - ax) / (length || 1),
        uz = (bz - az) / (length || 1);
      for (let d = 0; d < length; d += (0.2 + random() * 0.65) / density) {
        const side = (random() - 0.5) * path.width * 1.25;
        const x = ax + ux * d - uz * side,
          z = az + uz * d + ux * side;
        if (
          water.some((w) =>
            w.kind === "pond"
              ? insidePolygon(x, z, w.points)
              : polylineDistance(x, z, w.points) < (w.width ?? 4) / 2 + 0.8,
          )
        )
          continue;
        stone(x, z, 0.035 + random() * 0.1);
      }
    }
  for (const river of water) {
    if (river.kind !== "river") continue;
    for (let k = 0; k + 1 < river.points.length; k += 1) {
      const [ax, az] = river.points[k]!,
        [bx, bz] = river.points[k + 1]!;
      const length = Math.hypot(bx - ax, bz - az),
        ux = (bx - ax) / (length || 1),
        uz = (bz - az) / (length || 1);
      for (let d = 0; d < length; d += 1.25 / density) {
        const side = (random() > 0.5 ? 1 : -1) * ((river.width ?? 4) / 2 + 0.25 + random() * 0.9);
        stone(ax + ux * d - uz * side, az + uz * d + ux * side, 0.25 + random() * 0.5);
      }
    }
  }
  if (!matrices.length) return null;
  const mesh = CreateIcoSphere(
    "ground-pebbles",
    { radius: 0.5, subdivisions: 2, flat: false },
    scene,
  );
  const material = new PBRMaterial("ground-pebbles-matte", scene);
  material.albedoColor = Color3.FromHexString("#8e8876").toLinearSpace();
  material.roughness = 0.95;
  material.metallic = 0;
  mesh.material = material;
  mesh.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
  mesh.thinInstanceSetBuffer("color", new Float32Array(tints), 4, true);
  mesh.thinInstanceRefreshBoundingInfo(false);
  mesh.receiveShadows = true;
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
}
