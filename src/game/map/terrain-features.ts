import "@babylonjs/core/Meshes/thinInstanceMesh";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import { gridWidth, groundHeightAt, type GroundData } from "./ground";
import type { LayoutGround, LayoutMarker, LayoutPath, LayoutWater } from "./layout";

// Paths and water drawn into the ground (spec 220l). The ground a person paints stays as it is; when the village is
// built, a copy of it gets every river and pond carved in (a channel down to the water's depth, wet banks, a sandy
// bed) and every path pressed in (a little lower, painted dirt or stone), then the water surfaces, the cobbles and
// the blocks that keep feet out of the water are made from the same shapes. Moving a path never leaves a trench.

/** How far a river's banks reach past its edge, in metres (they slope from the bed up to the ground). */
export const BANK = 1.6;
/** How much a path presses into the ground, in metres. */
export const PATH_DEPTH = 0.04;

/** Distance from a point to a polyline on the ground, and how far along it (0–1 per segment index). O(S). */
export function polylineDistance(
  x: number,
  z: number,
  points: readonly (readonly [number, number])[],
): number {
  let best = Infinity;
  for (let k = 0; k + 1 < points.length; k += 1) {
    const [ax, az] = points[k]!;
    const [bx, bz] = points[k + 1]!;
    const dx = bx - ax;
    const dz = bz - az;
    const len = dx * dx + dz * dz;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return best;
}

/** Whether a point is inside a closed outline (even-odd rule). O(S). */
export function insidePolygon(
  x: number,
  z: number,
  points: readonly (readonly [number, number])[],
): boolean {
  let inside = false;
  for (let k = 0, m = points.length - 1; k < points.length; m = k, k += 1) {
    const [ax, az] = points[k]!;
    const [bx, bz] = points[m]!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** How deep under water a point is, 0–1 (1 in the middle of the bed), and 0–1 how wet its bank is. */
function wetness(w: LayoutWater, x: number, z: number): { bed: number; bank: number } {
  if (w.kind === "pond") {
    const edge = polylineDistance(x, z, [...w.points, w.points[0]!]);
    const inside = insidePolygon(x, z, w.points);
    const bed = inside ? smooth(edge / BANK) : 0;
    const bank = inside ? 1 : smooth(1 - edge / BANK);
    return { bed, bank };
  }
  const half = (w.width ?? 4) / 2;
  const d = polylineDistance(x, z, w.points);
  // Inward erosion breaks ruler-straight shores and stays inside the blocked channel.
  const erosion = Math.min(half * 0.1, 0.2 + 0.12 * Math.sin(x * 0.8) + 0.07 * Math.cos(z * 0.63));
  return {
    bed: smooth((half - d - erosion) / (half * 0.6)),
    bank: smooth((half + BANK - d) / BANK),
  };
}

function setLayer(
  paint: Uint8Array,
  at: number,
  layers: number,
  layer: number,
  amount: number,
): void {
  if (layer < 0 || amount <= 0) return;
  const current = paint[at + layer]!;
  const target = Math.round(current + (255 - current) * Math.min(1, amount));
  let others = 0;
  for (let l = 0; l < layers; l += 1) if (l !== layer) others += paint[at + l]!;
  let given = 0;
  for (let l = 0; l < layers; l += 1) {
    if (l === layer) continue;
    const v = others > 0 ? Math.floor((paint[at + l]! * (255 - target)) / others) : 0;
    paint[at + l] = v;
    given += v;
  }
  paint[at + layer] = 255 - given;
}

/**
 * The ground as it is drawn: a copy of the painted ground with the water and paths applied. Time O(P · S) for P grid
 * points and S path and water segments.
 */
export function effectiveGround(
  g: LayoutGround,
  base: GroundData,
  paths: readonly LayoutPath[],
  water: readonly LayoutWater[],
): GroundData {
  if (paths.length === 0 && water.length === 0) return base;
  const heights = base.heights.slice();
  const paint = base.paint.slice();
  const w = gridWidth(g);
  const layers = g.layers.length;
  const layer = (name: string) => g.layers.indexOf(name);
  const [mud, sand, dirt, stone] = [layer("mud"), layer("sand"), layer("dirt"), layer("stone")];
  for (let p = 0; p < heights.length; p += 1) {
    const x = g.origin[0] + (p % w) * g.cell;
    const z = g.origin[1] + Math.floor(p / w) * g.cell;
    for (const river of water) {
      const { bed, bank } = wetness(river, x, z);
      if (bank <= 0) continue;
      const floor = river.level - river.depth;
      // Down from the ground towards the bed through the bank, then the bed itself.
      const lowered =
        heights[p]! + (Math.min(heights[p]!, river.level + 0.05) - heights[p]!) * bank;
      heights[p] = lowered + (floor - lowered) * bed;
      setLayer(paint, p * layers, layers, mud, bank * (1 - bed) * 0.85);
      setLayer(paint, p * layers, layers, sand, bed);
    }
    for (const path of paths) {
      const d = polylineDistance(x, z, path.points);
      const t = smooth((path.width / 2 + 0.35 - d) / 0.7);
      if (t <= 0) continue;
      heights[p] = heights[p]! - PATH_DEPTH * t;
      // Dirt all the way, then stone over most of it on cobbled and stone paths.
      setLayer(paint, p * layers, layers, dirt, t);
      if (path.style !== "dirt") setLayer(paint, p * layers, layers, stone, t * 0.55);
    }
  }
  return { heights, paint };
}

const WATER_COLOUR = "#2f8f9a";

function waterMaterial(scene: Scene): PBRMaterial {
  const m = new PBRMaterial("water", scene);
  m.albedoColor = Color3.FromHexString(WATER_COLOUR).toLinearSpace();
  m.metallic = 0;
  m.roughness = 0.08;
  m.alpha = 0.82;
  m.backFaceCulling = false;
  return m;
}

/**
 * The water surfaces: each river a ribbon at its level, wide enough to meet its banks; each pond its outline filled.
 * Named `water:<id>`. Time O(S).
 */
export function buildWater(scene: Scene, water: readonly LayoutWater[]): Mesh[] {
  const material = water.length > 0 ? waterMaterial(scene) : null;
  return water.map((w) => {
    const positions: number[] = [];
    const indices: number[] = [];
    const uvs: number[] = [];
    if (w.kind === "river") {
      const half = (w.width ?? 4) / 2 + BANK * 0.6;
      let downstream = 0;
      w.points.forEach(([x, z], k) => {
        const [px, pz] = w.points[Math.max(0, k - 1)]!;
        const [nx, nz] = w.points[Math.min(w.points.length - 1, k + 1)]!;
        const dx = nx - px;
        const dz = nz - pz;
        const len = Math.hypot(dx, dz) || 1;
        const ox = (-dz / len) * half;
        const oz = (dx / len) * half;
        positions.push(x + ox, w.level, z + oz, x - ox, w.level, z - oz);
        if (k > 0) downstream += Math.hypot(x - px, z - pz);
        uvs.push(0, downstream, 1, downstream);
        if (k > 0) {
          const a = (k - 1) * 2;
          indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      });
    } else {
      // A fan from the outline's middle: right for the gentle, roughly round ponds a village has.
      const cx = w.points.reduce((s, p) => s + p[0], 0) / w.points.length;
      const cz = w.points.reduce((s, p) => s + p[1], 0) / w.points.length;
      positions.push(cx, w.level, cz);
      for (const [x, z] of w.points) positions.push(x, w.level, z);
      for (let k = 0; k < w.points.length; k += 1)
        indices.push(0, 1 + k, 1 + ((k + 1) % w.points.length));
    }
    const mesh = new Mesh(`water:${w.id}`, scene);
    const data = new VertexData();
    data.positions = positions;
    // Across-bank coordinate for a light foam rim, with continuous downstream ripples.
    data.uvs =
      w.kind === "river"
        ? uvs
        : positions.flatMap((_, i) => (i % 3 === 0 ? [positions[i]!, positions[i + 2]!] : []));
    data.indices = indices;
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    for (let k = 1; k < normals.length; k += 3) normals[k] = 1;
    for (let k = 0; k < normals.length; k += 3) {
      normals[k] = 0;
      normals[k + 2] = 0;
    }
    data.normals = normals;
    data.applyToMesh(mesh);
    mesh.material = material;
    mesh.isPickable = false;
    return mesh;
  });
}

/** Boxes over the water that keep feet out (the navmesh cuts them away): one per river segment, one per pond. */
export function waterBlocks(water: readonly LayoutWater[]): LayoutMarker[] {
  const blocks: LayoutMarker[] = [];
  for (const w of water) {
    if (w.kind === "river") {
      for (let k = 0; k + 1 < w.points.length; k += 1) {
        const [ax, az] = w.points[k]!;
        const [bx, bz] = w.points[k + 1]!;
        const length = Math.hypot(bx - ax, bz - az);
        blocks.push({
          id: `block-water-${w.id}-${k + 1}`,
          kind: "block",
          name: `water-${w.id}-${k + 1}`,
          position: [(ax + bx) / 2, w.level - w.depth, (az + bz) / 2],
          size: [w.width ?? 4, w.depth + 2, length + 0.5],
          // The box's depth lies along the segment: its yaw is the segment's compass bearing.
          yaw: ((Math.atan2(bx - ax, bz - az) * 180) / Math.PI + 360) % 360,
        });
      }
    } else {
      const xs = w.points.map((p) => p[0]);
      const zs = w.points.map((p) => p[1]);
      blocks.push({
        id: `block-water-${w.id}`,
        kind: "block",
        name: `water-${w.id}`,
        position: [
          (Math.min(...xs) + Math.max(...xs)) / 2,
          w.level - w.depth,
          (Math.min(...zs) + Math.max(...zs)) / 2,
        ],
        size: [Math.max(...xs) - Math.min(...xs), w.depth + 2, Math.max(...zs) - Math.min(...zs)],
        yaw: 0,
      });
    }
  }
  return blocks;
}

/** Cobbles along cobbled paths and stepping stones along stone paths, as one thin-instanced stone. Time O(L). */
export function buildCobbles(
  scene: Scene,
  g: LayoutGround,
  data: GroundData,
  paths: readonly LayoutPath[],
): Mesh | null {
  const matrices: number[] = [];
  let seed = 1;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (const path of paths) {
    if (path.style === "dirt") continue;
    const spacing = path.style === "cobbles" ? 0.42 : 1.1;
    const across = path.style === "cobbles" ? Math.max(1, Math.floor(path.width / spacing)) : 1;
    for (let k = 0; k + 1 < path.points.length; k += 1) {
      const [ax, az] = path.points[k]!;
      const [bx, bz] = path.points[k + 1]!;
      const len = Math.hypot(bx - ax, bz - az);
      const ux = (bx - ax) / (len || 1);
      const uz = (bz - az) / (len || 1);
      for (let s = 0; s < len; s += spacing) {
        for (let c = 0; c < across; c += 1) {
          const off = across === 1 ? 0 : (c - (across - 1) / 2) * spacing;
          const x = ax + ux * s - uz * off + (random() - 0.5) * 0.08;
          const z = az + uz * s + ux * off + (random() - 0.5) * 0.08;
          const size = path.style === "cobbles" ? 0.3 + random() * 0.08 : 0.6 + random() * 0.25;
          const y = groundHeightAt(g, data, x, z);
          Matrix.Compose(
            new Vector3(
              size,
              path.style === "cobbles" ? 0.09 : 0.14,
              size * (0.8 + random() * 0.3),
            ),
            Quaternion.RotationYawPitchRoll(random() * Math.PI, 0, 0),
            new Vector3(x, y + 0.01, z),
          ).copyToArray(matrices, matrices.length);
        }
      }
    }
  }
  if (matrices.length === 0) return null;
  const stone = CreateBox("path-stones", { size: 1 }, scene);
  const material = new PBRMaterial("path-stone", scene);
  material.albedoColor = Color3.FromHexString("#a8a294").toLinearSpace();
  material.metallic = 0;
  material.roughness = 0.9;
  stone.material = material;
  stone.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
  stone.isPickable = false;
  stone.receiveShadows = true;
  return stone;
}
