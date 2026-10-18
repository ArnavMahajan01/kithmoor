// Measures a model file the way the game will see it (spec 220c): loads the .glb with Babylon's glTF loader on a
// NullEngine and reports its bounds in the layout's axes (x east, y up, z north), its triangle count and its materials.
// The loader turns Blender's east into Babylon's -X and north into -Z (the map-editor skill), so both flip back here.
import "@babylonjs/core/Materials/standardMaterial";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Scene } from "@babylonjs/core/scene";
import { loadGlbFile } from "@game/map/test-village";

export interface ModelMeasure {
  readonly bounds: {
    readonly min: [number, number, number];
    readonly max: [number, number, number];
  };
  readonly triangles: number;
  readonly materials: readonly string[];
  readonly meshes: number;
  /** Where the model's `door` empty is, relative to its origin (layout axes), if it has one. */
  readonly door?: [number, number, number];
}

const mm = (n: number): number => Math.round(n * 1000) / 1000 || 0;

/** Time O(V) for V vertices in the file. */
export async function measureModel(path: string): Promise<ModelMeasure> {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const container = await loadGlbFile(scene, path);
    container.addAllToScene();
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    let triangles = 0;
    let meshes = 0;
    const materials = new Set<string>();
    for (const mesh of container.meshes) {
      if (!(mesh instanceof Mesh) || mesh.getTotalVertices() === 0) continue;
      meshes += 1;
      triangles += mesh.getTotalIndices() / 3;
      if (mesh.material) materials.add(mesh.material.name);
      mesh.computeWorldMatrix(true);
      const box = mesh.getBoundingInfo().boundingBox;
      // Babylon (x, y, z) -> layout (-x, y, -z): a minimum becomes a maximum on the flipped axes.
      const lo = [-box.maximumWorld.x, box.minimumWorld.y, -box.maximumWorld.z];
      const hi = [-box.minimumWorld.x, box.maximumWorld.y, -box.minimumWorld.z];
      for (let k = 0; k < 3; k += 1) {
        min[k] = Math.min(min[k]!, lo[k]!);
        max[k] = Math.max(max[k]!, hi[k]!);
      }
    }
    if (meshes === 0) throw new Error(`${path} has no meshes`);
    const doorNode = container.transformNodes.find((n) => n.name === "door");
    let door: [number, number, number] | undefined;
    if (doorNode) {
      const at = doorNode.getAbsolutePosition();
      door = [mm(-at.x), mm(at.y), mm(-at.z)];
    }
    return {
      ...(door ? { door } : {}),
      bounds: {
        min: [mm(min[0]!), mm(min[1]!), mm(min[2]!)],
        max: [mm(max[0]!), mm(max[1]!), mm(max[2]!)],
      },
      triangles,
      materials: [...materials].sort(),
      meshes,
    };
  } finally {
    scene.dispose();
    engine.dispose();
  }
}
