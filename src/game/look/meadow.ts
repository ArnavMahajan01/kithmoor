import "@babylonjs/core/Meshes/thinInstanceMesh";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import type { Navmesh } from "../map/navmesh";
import { gridWidth, groundHeightAt, type GroundData } from "../map/ground";
import type { LayoutWater } from "../map/layout";
import type { LayoutGround } from "../map/layout";
import type { LayoutPath } from "../map/layout";
import { insidePolygon, polylineDistance } from "../map/terrain-features";
import { WindPlugin } from "./wind";

/** Deterministic decoration only. Paths, water and blockers stay clear; no sim state is changed. O(attempts * paths). */
export function meadowMatrices(
  bounds: { min: Vector3; max: Vector3 },
  navmesh: Pick<Navmesh, "closestPoint">,
  paths: readonly LayoutPath[],
  count: number,
  ground?: { descriptor: LayoutGround; data: GroundData },
  water: readonly LayoutWater[] = [],
): Float32Array {
  const matrices: number[] = [];
  let seed = 227;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (let attempt = 0; attempt < count * 8 && matrices.length / 16 < count; attempt += 1) {
    const x = bounds.min.x + 1 + random() * (bounds.max.x - bounds.min.x - 2);
    const z = bounds.min.z + 1 + random() * (bounds.max.z - bounds.min.z - 2);
    if (paths.some((p) => polylineDistance(x, z, p.points) < p.width / 2 + 0.4)) continue;
    if (
      water.some((w) =>
        w.kind === "river"
          ? polylineDistance(x, z, w.points) < (w.width ?? 4) / 2 + 0.25
          : insidePolygon(x, z, w.points),
      )
    )
      continue;
    let height = 0;
    if (ground) {
      const { descriptor: g, data } = ground;
      const col = Math.round((x - g.origin[0]) / g.cell),
        row = Math.round((z - g.origin[1]) / g.cell);
      const offset = (row * gridWidth(g) + col) * g.layers.length;
      const cover = g.layers.reduce(
        (sum, layer, i) => sum + (/grass|flowers/.test(layer) ? (data.paint[offset + i] ?? 0) : 0),
        0,
      );
      if (cover < 180) continue;
      height = groundHeightAt(g, data, x, z);
    }
    const point = navmesh.closestPoint(new Vector3(x, height, z), 0.3);
    if (!point || Math.hypot(point.x - x, point.z - z) > 0.05) continue;
    // Recast's voxel surface is slightly raised; blades start at the authored flat meadow.
    point.y = ground ? height : point.y - 0.1;
    const scale = 0.7 + random() * 0.6;
    Matrix.Scaling(scale, scale, scale)
      .multiply(Matrix.RotationY(random() * Math.PI))
      .multiply(Matrix.Translation(point.x, point.y, point.z))
      .copyToArray(matrices, matrices.length);
  }
  return new Float32Array(matrices);
}

/** Three crossed, tapered blades per clump, one draw call, no grass shadows. */
export function addMeadow(scene: Scene, matrices: Float32Array, clock: () => number): Mesh | null {
  if (matrices.length === 0) return null;
  const mesh = new Mesh("wind-grass", scene);
  const data = new VertexData();
  const positions: number[] = [],
    indices: number[] = [],
    normals: number[] = [];
  for (let n = 0; n < 3; n += 1) {
    const a = (n * Math.PI) / 3;
    const x = Math.cos(a) * 0.09,
      z = Math.sin(a) * 0.09;
    positions.push(-x, 0, -z, x, 0, z, 0.02, 0.3 + n * 0.03, 0);
    indices.push(n * 3, n * 3 + 1, n * 3 + 2);
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.applyToMesh(mesh);
  const material = new PBRMaterial("meadow-grass", scene);
  material.albedoColor = Color3.FromHexString("#72a34c").toLinearSpace();
  material.roughness = 1;
  material.metallic = 0;
  material.backFaceCulling = false;
  new WindPlugin(material, clock, 0.16);
  mesh.material = material;
  mesh.thinInstanceSetBuffer("matrix", matrices, 16, true);
  mesh.thinInstanceRefreshBoundingInfo(false);
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true; // shader sway extends a few centimetres past the static bounds
  return mesh;
}
