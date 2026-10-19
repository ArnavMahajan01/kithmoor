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

/** Nine curved blades per clump, root-to-tip tint and patch colours; one draw call, no grass shadows.
 * Time/space O(instances), with fixed-size shared geometry.
 */
export function addMeadow(scene: Scene, matrices: Float32Array, clock: () => number): Mesh | null {
  if (matrices.length === 0) return null;
  const mesh = new Mesh("wind-grass", scene);
  const data = new VertexData();
  const positions: number[] = [],
    indices: number[] = [],
    normals: number[] = [],
    colors: number[] = [];
  for (let blade = 0; blade < 9; blade += 1) {
    const angle = blade * 2.39996;
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    const height = 0.22 + (blade % 4) * 0.055;
    const radius = 0.025 + (blade % 3) * 0.042;
    const base = positions.length / 3;
    for (let row = 0; row < 3; row += 1) {
      const t = row / 3;
      const width = 0.024 * (1 - t * 0.8);
      const bend = t * t * 0.12;
      for (const side of [-1, 1]) {
        positions.push(
          dx * (radius + bend) - dz * width * side,
          height * t,
          dz * (radius + bend) + dx * width * side,
        );
        normals.push(dx * 0.2, 0.96, dz * 0.2);
        colors.push(0.32 + t * 0.5, 0.48 + t * 0.48, 0.18 + t * 0.21, 1);
      }
      if (row > 0) {
        const a = base + (row - 1) * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    positions.push(dx * (radius + 0.12), height, dz * (radius + 0.12));
    normals.push(dx * 0.2, 0.96, dz * 0.2);
    colors.push(0.88, 0.95, 0.46, 1);
    indices.push(base + 4, base + 5, base + 6);
  }
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.colors = colors;
  data.applyToMesh(mesh);
  mesh.hasVertexAlpha = false;
  const material = new PBRMaterial("meadow-grass", scene);
  material.albedoColor = Color3.FromHexString("#9cb75e").toLinearSpace();
  material.roughness = 1;
  material.metallic = 0;
  material.backFaceCulling = false;
  new WindPlugin(material, clock, 0.24);
  mesh.material = material;
  mesh.thinInstanceSetBuffer("matrix", matrices, 16, true);
  const tints = new Float32Array((matrices.length / 16) * 4);
  for (let n = 0; n < tints.length / 4; n += 1) {
    const x = matrices[n * 16 + 12]!,
      z = matrices[n * 16 + 14]!;
    const patch = (Math.sin(x * 0.35 + Math.cos(z * 0.24)) + 1) * 0.5;
    tints.set([0.72 + patch * 0.28, 0.83 + patch * 0.17, 0.68 + patch * 0.25, 1], n * 4);
  }
  mesh.thinInstanceSetBuffer("color", tints, 4, true);
  mesh.thinInstanceRefreshBoundingInfo(false);
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  return mesh;
}
