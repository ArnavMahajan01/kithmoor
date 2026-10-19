import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import type { Scene } from "@babylonjs/core/scene";
import { err, ok, type Result } from "@shared/result";
import type { LayoutGround } from "./layout";

// The ground of a layout village (spec 220k): a grid of heights and, at every grid point, a weight per paint layer
// (grass, dirt, sand, …), stored as two small binary files beside the layout. The game builds one mesh from them,
// named `nav:ground` so the navmesh (221) reads it like the old village's ground; its colour at each point is the
// layers' colours mixed by their weights, with a little per-point variation so large areas don't look flat.
// Grid point (i, j) is at x = origin.x + i * cell (east), z = origin.z + j * cell (north); rows run from the south.

/** The paint layers a new ground has, in order; the first is what unpainted ground is. */
export const GROUND_LAYERS = [
  "grass",
  "grass-dark",
  "grass-dry",
  "flowers",
  "dirt",
  "mud",
  "sand",
  "stone",
] as const;

/** Each layer's colour, from the Meadow palette (context/ui-context.md). */
export const LAYER_COLOURS: Readonly<Record<string, string>> = {
  grass: "#4e9a3c",
  "grass-dark": "#2e6b3a",
  "grass-dry": "#a7b85a",
  flowers: "#7fc24a",
  dirt: "#9c6a45",
  mud: "#6a5236",
  sand: "#d9bd86",
  stone: "#93a3b5",
  plaza: "#ecc489",
};

/** Slopes steeper than this can't be walked; the navmesh (221) leaves them out. */
export const MAX_WALKABLE_SLOPE_DEGREES = 35;

export interface GroundData {
  /** One height per grid point, (cells.x + 1) × (cells.z + 1), row by row from the south. */
  readonly heights: Float32Array;
  /** One byte per layer per grid point, point by point (all the layers of point 0, then point 1, …). */
  readonly paint: Uint8Array;
}

export const gridWidth = (g: LayoutGround) => g.cells[0] + 1;
export const gridDepth = (g: LayoutGround) => g.cells[1] + 1;
export const pointCount = (g: LayoutGround) => gridWidth(g) * gridDepth(g);

/** Flat ground at height 0, all of the first layer. Time O(P). */
export function flatGround(g: LayoutGround): GroundData {
  const n = pointCount(g);
  const paint = new Uint8Array(n * g.layers.length);
  for (let p = 0; p < n; p += 1) paint[p * g.layers.length] = 255;
  return { heights: new Float32Array(n), paint };
}

/** The two files' bytes as ground data, checked against the descriptor's sizes. */
export function decodeGround(
  g: LayoutGround,
  heights: ArrayBuffer,
  paint: ArrayBuffer,
): Result<GroundData, string> {
  const n = pointCount(g);
  if (heights.byteLength !== n * 4)
    return err(
      `${g.heights}: ${heights.byteLength} bytes, expected ${n * 4} (${gridWidth(g)} × ${gridDepth(g)} heights)`,
    );
  if (paint.byteLength !== n * g.layers.length)
    return err(`${g.paint}: ${paint.byteLength} bytes, expected ${n * g.layers.length}`);
  // Copies, so the data doesn't depend on the buffers it came in (and little-endian whatever the machine).
  const view = new DataView(heights);
  const h = new Float32Array(n);
  for (let p = 0; p < n; p += 1) h[p] = view.getFloat32(p * 4, true);
  return ok({ heights: h, paint: new Uint8Array(paint.slice(0)) });
}

/** The heights file's bytes (little-endian float32). Time O(P). */
export function encodeHeights(heights: Float32Array): ArrayBuffer {
  const out = new ArrayBuffer(heights.length * 4);
  const view = new DataView(out);
  for (let p = 0; p < heights.length; p += 1) view.setFloat32(p * 4, heights[p]!, true);
  return out;
}

/** The ground's height at a point (bilinear between grid points; the edge outside the grid). O(1). */
export function groundHeightAt(g: LayoutGround, data: GroundData, x: number, z: number): number {
  const w = gridWidth(g);
  const fx = Math.min(g.cells[0], Math.max(0, (x - g.origin[0]) / g.cell));
  const fz = Math.min(g.cells[1], Math.max(0, (z - g.origin[1]) / g.cell));
  const i = Math.min(g.cells[0] - 1, Math.floor(fx));
  const j = Math.min(g.cells[1] - 1, Math.floor(fz));
  const tx = fx - i;
  const tz = fz - j;
  const h = data.heights;
  const a = h[j * w + i]!;
  const b = h[j * w + i + 1]!;
  const c = h[(j + 1) * w + i]!;
  const d = h[(j + 1) * w + i + 1]!;
  return a * (1 - tx) * (1 - tz) + b * tx * (1 - tz) + c * (1 - tx) * tz + d * tx * tz;
}

/** A small, stable variation per grid point (0.92–1.08), so large painted areas don't look flat. O(1). */
function shade(i: number, j: number): number {
  let h = (i * 374761393 + j * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return 0.92 + ((h & 0xffff) / 0xffff) * 0.16;
}

/** The layer colours as linear RGB, in the descriptor's layer order. */
function layerColours(g: LayoutGround): Color3[] {
  return g.layers.map((name) =>
    Color3.FromHexString(LAYER_COLOURS[name] ?? "#4e9a3c").toLinearSpace(),
  );
}

/** Writes positions, colours and normals for the grid points in a rectangle (all of them by default). O(R). */
function fill(
  g: LayoutGround,
  data: GroundData,
  positions: Float32Array,
  colours: Float32Array,
  blends: Float32Array,
  region: GroundRegion = { i0: 0, j0: 0, i1: g.cells[0], j1: g.cells[1] },
): void {
  const w = gridWidth(g);
  const layers = g.layers.length;
  const tints = layerColours(g);
  for (let j = region.j0; j <= region.j1; j += 1) {
    for (let i = region.i0; i <= region.i1; i += 1) {
      const p = j * w + i;
      positions[p * 3] = g.origin[0] + i * g.cell;
      positions[p * 3 + 1] = data.heights[p]!;
      positions[p * 3 + 2] = g.origin[1] + j * g.cell;
      let r = 0;
      let gr = 0;
      let b = 0;
      let total = 0;
      blends.fill(0, p * 3, p * 3 + 3);
      for (let l = 0; l < layers; l += 1) {
        const weight = data.paint[p * layers + l]!;
        if (weight === 0) continue;
        const t = tints[l]!;
        r += t.r * weight;
        gr += t.g * weight;
        b += t.b * weight;
        total += weight;
        const layer = g.layers[l]!;
        const channel = /grass|flowers/.test(layer) ? 0 : /stone|plaza/.test(layer) ? 2 : 1;
        blends[p * 3 + channel] = blends[p * 3 + channel]! + weight / 255;
      }
      const s = shade(i, j) / Math.max(1, total);
      colours[p * 4] = total ? r * s : tints[0]!.r;
      colours[p * 4 + 1] = total ? gr * s : tints[0]!.g;
      colours[p * 4 + 2] = total ? b * s : tints[0]!.b;
      colours[p * 4 + 3] = 1;
    }
  }
}

/** Grid points in a rectangle, inclusive. */
export interface GroundRegion {
  readonly i0: number;
  readonly j0: number;
  readonly i1: number;
  readonly j1: number;
}

/** The ground as one mesh named `nav:ground`, coloured from its paint. Time O(P). */
export function buildGroundMesh(scene: Scene, g: LayoutGround, data: GroundData): Mesh {
  const w = gridWidth(g);
  const d = gridDepth(g);
  const n = w * d;
  const positions = new Float32Array(n * 3);
  const colours = new Float32Array(n * 4);
  const blends = new Float32Array(n * 3);
  fill(g, data, positions, colours, blends);
  const indices = new Uint32Array(g.cells[0] * g.cells[1] * 6);
  let k = 0;
  for (let j = 0; j < g.cells[1]; j += 1) {
    for (let i = 0; i < g.cells[0]; i += 1) {
      const a = j * w + i;
      // The winding Babylon draws as facing up (checked by the normals pointing up in ground.test.ts).
      indices[k++] = a;
      indices[k++] = a + 1;
      indices[k++] = a + w;
      indices[k++] = a + 1;
      indices[k++] = a + w + 1;
      indices[k++] = a + w;
    }
  }
  const normals = new Float32Array(n * 3);
  VertexData.ComputeNormals(positions, indices, normals);
  const vertex = new VertexData();
  vertex.positions = positions;
  vertex.indices = indices;
  vertex.normals = normals;
  vertex.colors = colours;
  const mesh = new Mesh("nav:ground", scene);
  vertex.applyToMesh(mesh, true);
  mesh.setVerticesData("terrainBlend", blends, true, 3);
  mesh.hasVertexAlpha = false;
  const material = new PBRMaterial("ground", scene);
  material.metallic = 0;
  material.roughness = 0.95;
  material.albedoColor = Color3.White();
  mesh.material = material;
  mesh.receiveShadows = true;
  mesh.isPickable = true;
  return mesh;
}

/** Updates a ground mesh after its data changed in a rectangle (a brush stroke). Time O(P) for the normals. */
export function updateGroundMesh(
  mesh: Mesh,
  g: LayoutGround,
  data: GroundData,
  region?: GroundRegion,
): void {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind) as Float32Array;
  const colours = mesh.getVerticesData(VertexBuffer.ColorKind) as Float32Array;
  const blends = mesh.getVerticesData("terrainBlend") as Float32Array;
  const indices = mesh.getIndices();
  if (!positions || !colours || !blends || !indices) return;
  fill(g, data, positions, colours, blends, region);
  const normals = new Float32Array(positions.length);
  VertexData.ComputeNormals(positions, indices, normals);
  mesh.updateVerticesData(VertexBuffer.PositionKind, positions, false, false);
  mesh.updateVerticesData(VertexBuffer.ColorKind, colours, false, false);
  mesh.updateVerticesData("terrainBlend", blends, false, false);
  mesh.updateVerticesData(VertexBuffer.NormalKind, normals, false, false);
  mesh.refreshBoundingInfo();
}

/**
 * Which cells are too steep to walk (more than MAX_WALKABLE_SLOPE_DEGREES across either diagonal of the cell), one
 * byte per cell, row by row from the south. For the navmesh (221). Time O(C).
 */
export function steepCells(g: LayoutGround, data: GroundData): Uint8Array {
  const w = gridWidth(g);
  const limit = Math.tan((MAX_WALKABLE_SLOPE_DEGREES * Math.PI) / 180) * g.cell;
  const out = new Uint8Array(g.cells[0] * g.cells[1]);
  for (let j = 0; j < g.cells[1]; j += 1) {
    for (let i = 0; i < g.cells[0]; i += 1) {
      const h = data.heights;
      const a = h[j * w + i]!;
      const b = h[j * w + i + 1]!;
      const c = h[(j + 1) * w + i]!;
      const d = h[(j + 1) * w + i + 1]!;
      const rise = Math.max(Math.abs(b - a), Math.abs(c - a), Math.abs(d - b), Math.abs(d - c));
      out[j * g.cells[0] + i] = rise > limit ? 1 : 0;
    }
  }
  return out;
}
