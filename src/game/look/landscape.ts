import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import { groundHeightAt, type GroundData } from "../map/ground";
import type { LayoutGround } from "../map/layout";

/** A non-walkable scenery ring, stitched to authored edge heights. Time/space O(grid points). */
export function addLandscape(
  scene: Scene,
  bounds: { min: Vector3; max: Vector3 },
  ground?: { descriptor: LayoutGround; data: GroundData },
): Mesh {
  const mesh = new Mesh("distant-landscape", scene);
  const vertex = new VertexData();
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const margin = 140,
    step = 5;
  // Include the exact map boundary in each axis so the ring cannot cover authored terrain.
  const axis = (min: number, max: number): number[] => {
    const values = [min - margin];
    for (let p = min - margin + step; p < min; p += step) values.push(p);
    values.push(min, max);
    for (let p = max + step; p <= max + margin; p += step) values.push(p);
    return values;
  };
  const xs = axis(bounds.min.x, bounds.max.x),
    zs = axis(bounds.min.z, bounds.max.z);
  for (const z of zs)
    for (const x of xs) {
      const dx = Math.max(bounds.min.x - x, 0, x - bounds.max.x);
      const dz = Math.max(bounds.min.z - z, 0, z - bounds.max.z);
      const distance = Math.hypot(dx, dz);
      const ramp = Math.min(1, distance / 32);
      const rolling =
        5 +
        4 * Math.sin(x * 0.037 + z * 0.018) +
        2.8 * Math.cos(z * 0.052 - x * 0.014) +
        1.5 * Math.sin(x * 0.094 + z * 0.077);
      const edge = ground ? groundHeightAt(ground.descriptor, ground.data, x, z) : 0;
      positions.push(x, edge + rolling * ramp * ramp - 0.03, z);
      const haze = Math.min(0.55, distance / 220);
      const colour = Color3.Lerp(
        Color3.FromHexString("#527743"),
        Color3.FromHexString("#8fa9a1"),
        haze,
      ).toLinearSpace();
      const shade = 0.93 + 0.07 * Math.sin(x * 0.13) * Math.cos(z * 0.1);
      colors.push(colour.r * shade, colour.g * shade, colour.b * shade, 1);
    }
  for (let j = 0; j < zs.length - 1; j += 1)
    for (let i = 0; i < xs.length - 1; i += 1) {
      if (xs[i] === bounds.min.x && zs[j] === bounds.min.z) continue;
      const a = j * xs.length + i;
      indices.push(a, a + 1, a + xs.length, a + 1, a + xs.length + 1, a + xs.length);
    }
  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);
  vertex.positions = positions;
  vertex.indices = indices;
  vertex.normals = normals;
  vertex.colors = colors;
  vertex.applyToMesh(mesh);
  const material = new PBRMaterial("landscape-matte", scene);
  material.metallic = 0;
  material.roughness = 1;
  mesh.material = material;
  mesh.isPickable = false;
  mesh.hasVertexAlpha = false;
  mesh.freezeWorldMatrix();
  return mesh;
}
