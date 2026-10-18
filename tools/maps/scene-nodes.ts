// Reads the named nodes out of a village `.glb` and checks them against the scene conventions (context/ui-context.md
// -> Maps, spec 217) and the content. Plain file parsing, no rendering, so it runs in Node: `npm run map:check`, and
// at the end of `npm run map:build` (spec 218). Positions are on the ground plane in Blender's terms (x east, y
// north), converted from glTF's Y-up (glTF x = east, glTF -z = north).

import type { SceneNode, Rect, NodeKind } from "@game/map/checks/scene-rules";
export { checkScene } from "@game/map/checks/scene-rules";
export type { SceneNode, Rect, NodeKind, ContentFacts } from "@game/map/checks/scene-rules";

interface GltfNode {
  name?: string;
  mesh?: number;
  translation?: number[];
  scale?: number[];
  rotation?: number[];
  extras?: Record<string, unknown>;
  children?: number[];
}

interface Gltf {
  nodes?: GltfNode[];
  meshes?: { primitives: { attributes: Record<string, number> }[] }[];
  accessors?: { min?: number[]; max?: number[]; normalized?: boolean; componentType?: number }[];
}

/** The largest value of each integer component type, which a normalised accessor maps to 1. */
const NORMALIZED_MAX: Readonly<Record<number, number>> = {
  5120: 127,
  5121: 255,
  5122: 32767,
  5123: 65535,
};

const KINDS: ReadonlySet<string> = new Set([
  "zone",
  "spawn",
  "anchor",
  "point",
  "slot",
  "door",
  "nav",
  "block",
]);

/** The JSON chunk of a binary glTF. */
export function readGlbJson(bytes: Uint8Array): Gltf {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("not a .glb file (no glTF magic)");
  const length = view.getUint32(12, true);
  if (view.getUint32(16, true) !== 0x4e4f534a)
    throw new Error("the .glb's first chunk is not JSON");
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length))) as Gltf;
}

/**
 * Every top-level node with its ground position and, for meshes, the ground rectangle they cover. Only translation
 * and scale are applied (the build never rotates zones, blockers or points; rotation would be ignored here).
 * Time O(N) for N nodes.
 */
export function sceneNodes(gltf: Gltf): SceneNode[] {
  const nodes = gltf.nodes ?? [];
  return nodes.map((node) => {
    const name = node.name ?? "";
    const [head = "", ...parts] = name.split(":");
    const t = node.translation ?? [0, 0, 0];
    const s = node.scale ?? [1, 1, 1];
    let area: Rect | null = null;
    if (node.mesh !== undefined) {
      const position = gltf.meshes?.[node.mesh]?.primitives[0]?.attributes["POSITION"];
      const accessor = position === undefined ? undefined : gltf.accessors?.[position];
      if (accessor?.min && accessor.max) {
        // Quantized positions (KHR_mesh_quantization, written by the optimiser) are normalised integers.
        const unit = accessor.normalized ? (NORMALIZED_MAX[accessor.componentType ?? 0] ?? 1) : 1;
        const xs = [accessor.min[0] ?? 0, accessor.max[0] ?? 0].map(
          (v) => (v / unit) * (s[0] ?? 1) + (t[0] ?? 0),
        );
        const zs = [accessor.min[2] ?? 0, accessor.max[2] ?? 0].map(
          (v) => (v / unit) * (s[2] ?? 1) + (t[2] ?? 0),
        );
        area = {
          x0: Math.min(...xs),
          x1: Math.max(...xs),
          y0: Math.min(...zs.map((z) => -z)),
          y1: Math.max(...zs.map((z) => -z)),
        };
      }
    }
    return {
      name,
      kind: KINDS.has(head) && parts.length > 0 ? (head as NodeKind) : null,
      parts,
      at: { x: t[0] ?? 0, y: -(t[2] ?? 0) },
      area,
      extras: node.extras ?? {},
    };
  });
}
