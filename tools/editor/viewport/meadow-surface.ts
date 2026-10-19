import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { VillageScene } from "@game/map/load-village";
import type { Navmesh } from "@game/map/navmesh";

const CELL = 4;
interface Block {
  readonly inverse: Matrix;
  readonly min: Vector3;
  readonly max: Vector3;
  readonly y: number;
}

/** Decoration-only footprint sampler, so brush previews need no Recast rebuild.
 * Build time/space O(blocks + occupied grid cells); each sample O(local blocks).
 * The game still uses its actual navigation mesh. Water/path/paint checks remain in meadowMatrices.
 */
export function editorMeadowSurface(village: VillageScene): Pick<Navmesh, "closestPoint"> {
  const cells = new Map<string, Block[]>();
  for (const { node } of village.markers.block) {
    if (!(node instanceof AbstractMesh)) continue;
    node.computeWorldMatrix(true);
    const box = node.getBoundingInfo().boundingBox;
    const block: Block = {
      inverse: Matrix.Invert(node.getWorldMatrix()),
      min: box.minimum.clone(),
      max: box.maximum.clone(),
      y: node.getAbsolutePosition().y,
    };
    for (
      let x = Math.floor(box.minimumWorld.x / CELL);
      x <= Math.floor(box.maximumWorld.x / CELL);
      x += 1
    )
      for (
        let z = Math.floor(box.minimumWorld.z / CELL);
        z <= Math.floor(box.maximumWorld.z / CELL);
        z += 1
      ) {
        const key = `${x}:${z}`;
        const bucket = cells.get(key);
        if (bucket) bucket.push(block);
        else cells.set(key, [block]);
      }
  }
  const flat = new Vector3(),
    local = new Vector3();
  return {
    closestPoint(point) {
      for (const block of cells.get(
        `${Math.floor(point.x / CELL)}:${Math.floor(point.z / CELL)}`,
      ) ?? []) {
        flat.set(point.x, block.y, point.z);
        Vector3.TransformCoordinatesToRef(flat, block.inverse, local);
        if (
          local.x >= block.min.x &&
          local.x <= block.max.x &&
          local.z >= block.min.z &&
          local.z <= block.max.z
        )
          return null;
      }
      return point;
    },
  };
}
