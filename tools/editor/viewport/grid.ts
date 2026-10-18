// What the editor draws on the ground that the game doesn't (spec 220e): a metre grid with a stronger line every 10 m
// and the two axes, and each location's area tinted in its own colour.
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { LayoutMarker } from "@game/map/layout";

const GRID_Y = 0.06;

/** A grid over the area from min to max (x, z), snapped out to whole 10 m. Time O(W + D) lines. */
export function createGrid(scene: Scene, min: Vector3, max: Vector3): LinesMesh {
  const x0 = Math.floor(min.x / 10) * 10;
  const x1 = Math.ceil(max.x / 10) * 10;
  const z0 = Math.floor(min.z / 10) * 10;
  const z1 = Math.ceil(max.z / 10) * 10;
  const lines: Vector3[][] = [];
  const colors: Color4[][] = [];
  const colour = (n: number, axis: "x" | "z") =>
    n === 0
      ? axis === "x"
        ? new Color4(0.95, 0.4, 0.35, 0.8)
        : new Color4(0.35, 0.6, 1, 0.8)
      : n % 10 === 0
        ? new Color4(1, 1, 1, 0.32)
        : new Color4(1, 1, 1, 0.1);
  for (let x = x0; x <= x1; x += 1) {
    const c = colour(x, "z");
    lines.push([new Vector3(x, GRID_Y, z0), new Vector3(x, GRID_Y, z1)]);
    colors.push([c, c]);
  }
  for (let z = z0; z <= z1; z += 1) {
    const c = colour(z, "x");
    lines.push([new Vector3(x0, GRID_Y, z), new Vector3(x1, GRID_Y, z)]);
    colors.push([c, c]);
  }
  const grid = CreateLineSystem("editor-grid", { lines, colors, useVertexAlpha: true }, scene);
  grid.isPickable = false;
  grid.alwaysSelectAsActiveMesh = true;
  return grid;
}

/** A stable, distinct colour for a location name. */
export function locationColour(location: string): Color3 {
  let hash = 0;
  for (const ch of location) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return Color3.FromHSV(hash % 360, 0.55, 0.95);
}

/** Each zone's area as a tinted, unlit patch just above the ground. Time O(Z). */
export function zoneTints(scene: Scene, markers: readonly LayoutMarker[]): Mesh[] {
  const tints: Mesh[] = [];
  for (const marker of markers) {
    if (marker.kind !== "zone") continue;
    const [w, , d] = marker.size;
    const patch = CreateGround(`editor-zone-tint:${marker.id}`, { width: w, height: d }, scene);
    patch.position.set(marker.position[0], GRID_Y + 0.01, marker.position[2]);
    patch.rotation.y = (marker.yaw * Math.PI) / 180;
    const material = new StandardMaterial(`editor-zone-tint:${marker.id}`, scene);
    material.disableLighting = true;
    material.emissiveColor = locationColour(marker.location);
    material.alpha = 0.16;
    material.backFaceCulling = false;
    patch.material = material;
    patch.isPickable = false;
    tints.push(patch);
  }
  return tints;
}
