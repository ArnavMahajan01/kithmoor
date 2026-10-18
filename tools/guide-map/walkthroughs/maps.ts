// Walkthroughs for the 15-maps guides: the real scene checker (tools/maps/scene-nodes.ts) on small scenes built here
// as glTF JSON, checked against the real starter content. No file is read, so they run in the browser too.

import { checkScene, sceneNodes, type SceneNode } from "../../maps/scene-nodes";
import { villageContent } from "../../maps/village-content";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

/** A glTF with one quantised box mesh per zone/blocker and plain nodes for points, like the optimiser writes. */
function gltf(
  meshes: readonly { name: string; x0: number; y0: number; x1: number; y1: number }[],
  points: readonly { name: string; x: number; y: number; facing?: number }[],
) {
  // Positions stored as normalised shorts (-32767..32767 = -1..1), scaled and moved by the node, as
  // KHR_mesh_quantization does. glTF is Y up with north at -Z.
  return {
    nodes: [
      ...meshes.map((m, i) => ({
        name: m.name,
        mesh: i,
        translation: [(m.x0 + m.x1) / 2, 0, -(m.y0 + m.y1) / 2],
        scale: [(m.x1 - m.x0) / 2, 1.5, (m.y1 - m.y0) / 2],
      })),
      ...points.map((p) => ({
        name: p.name,
        translation: [p.x, 0, -p.y],
        ...(p.facing === undefined ? {} : { extras: { facing: p.facing } }),
      })),
    ],
    meshes: meshes.map((_, i) => ({ primitives: [{ attributes: { POSITION: i } }] })),
    accessors: meshes.map(() => ({
      min: [-32767, 0, -32767],
      max: [32767, 32767, 32767],
      normalized: true,
      componentType: 5122,
    })),
  };
}

const kinds = (nodes: readonly SceneNode[]) =>
  [...new Set(nodes.map((n) => n.kind ?? "scenery"))].join(", ");

export const MAPS: Walkthroughs = {
  "15-maps/00-overview.md": {
    intro:
      "Checking a village scene against the content: what it must match, how names become nodes, and what the checker says about a half-built village.",
    run() {
      const content = villageContent();
      const indoor = [...content.locations].filter(([, l]) => l.indoors).map(([n]) => n);
      const half = sceneNodes(
        gltf(
          [
            { name: "nav:ground", x0: -48, y0: -25, x1: 48, y1: 36 },
            { name: "zone:square", x0: -10, y0: -8, x1: 10, y1: 8 },
            { name: "zone:well", x0: -20, y0: -17, x1: -8, y1: -8.5 },
          ],
          [
            { name: "spawn:player-start", x: 0, y: -6, facing: 0 },
            { name: "anchor:square:1", x: -4, y: -3 },
            { name: "anchor:square:2", x: 4, y: -3 },
            { name: "anchor:well:1", x: -16.5, y: -12 },
            { name: "scenery-trees", x: 0, y: 0 },
          ],
        ),
      );
      const problems = checkScene(half, content);
      return [
        {
          title: "What the scene must match",
          text: "The checker reads the starter content: the ten locations (and which are indoors), the objects, and where each object starts. Ids become their name parts, as scene names use them.",
          code: ["src/game/map/checks/content.ts#villageContent"],
          show: lines(
            `locations: ${[...content.locations.keys()].join(", ")}`,
            `indoors (need a door): ${indoor.join(", ")}`,
            `objects starting at a place: ${show(Object.fromEntries(content.startsAt))}`,
          ),
        },
        {
          title: "Names become nodes",
          text: "Every node's name is split into a kind and parts; its position goes from glTF's Y-up axes to the ground (x east, y north). Anything without a known kind is scenery and is never read.",
          code: ["tools/maps/scene-nodes.ts#sceneNodes", "tools/maps/scene-nodes.ts#readGlbJson"],
          show: lines(`kinds: ${kinds(half)}`, show(half.find((n) => n.name === "anchor:well:1"))),
        },
        {
          title: "A half-built village",
          text: "Two zones, three anchors and a spawn. The checker lists everything still missing in plain words, so the build fails until every place has its zone, anchors, slots and door.",
          code: ["src/game/map/checks/scene-rules.ts#checkScene"],
          show: lines(`${problems.length} problems, the first ten:`, ...problems.slice(0, 10)),
        },
        {
          title: "The real village",
          text: "npm run map:build runs Blender, then glTF Transform (keeping named nodes), then this same check on assets/maps/village.glb: 10 zones, 32 anchors, 5 doors, 21 slots, and no problems. A test checks the file too.",
          code: ["tools/maps/check-village.ts#checkVillageFile"],
          show: "assets/maps/village.glb: 108 nodes; zones 10, anchors 32, doors 5, slots 21, points 1, spawns 1, nav 13, blockers 11\n  ✓ every location has its zone, anchors, slots and (indoors) its door",
        },
      ];
    },
    questions: [
      {
        q: "Why does the scene find places by node name instead of the sim storing coordinates?",
        options: [
          "Blender can't export coordinates",
          "The sim stays a graph of places, small and testable without a screen; only the scene knows where things are",
          "Names load faster than numbers",
        ],
        answer: 1,
        why: "The sim never had coordinates. The scene connects to it through names like zone:well, so either side can change without the other.",
      },
      {
        q: "Which locations need a door: node?",
        options: [
          "All ten",
          "The indoor ones (chapel, tavern, three cottages)",
          "Only the ones with objects in them",
        ],
        answer: 1,
        why: "A door is where people go in and out of an indoor location; outdoor places have none, and the checker reports a door on one.",
      },
    ],
  },
  "15-maps/01-the-village-scene.md": {
    intro:
      "The checker's finer rules on small scenes: quantised bounds, facing, overlapping zones, crowded anchors, a doorstep anchor outside its zone, and a Blender duplicate name.",
    run() {
      const content = villageContent();
      const scene = gltf(
        [{ name: "zone:cottage-elda", x0: 23.7, y0: 8.5, x1: 31.5, y1: 13.5 }],
        [{ name: "door:cottage-elda", x: 25.3, y: 9.75, facing: 270 }],
      );
      const nodes = sceneNodes(scene);
      const zone = nodes.find((n) => n.kind === "zone");
      const door = nodes.find((n) => n.kind === "door");
      const raw = scene.accessors[0];
      const problemsFor = (
        meshes: Parameters<typeof gltf>[0],
        points: Parameters<typeof gltf>[1],
      ) => checkScene(sceneNodes(gltf(meshes, points)), content);
      const crowded = problemsFor(
        [
          { name: "zone:square", x0: -10, y0: -8, x1: 12, y1: 8 },
          { name: "zone:tavern", x0: 10.5, y0: -3, x1: 25.7, y1: 7 },
        ],
        [
          { name: "anchor:square:1", x: -4, y: -3 },
          { name: "anchor:square:2", x: -3.5, y: -3 },
          { name: "spawn:player-start.001", x: 0, y: -6 },
        ],
      ).filter((p) => /overlap|closer|duplicate/.test(p));
      const outside = problemsFor(
        [{ name: "zone:cottage-elda", x0: 23.7, y0: 8.5, x1: 31.5, y1: 13.5 }],
        [
          { name: "anchor:cottage-elda:1", x: 24.9, y: 8.25, facing: 270 },
          { name: "anchor:cottage-elda:2", x: 24.9, y: 11.25, facing: 270 },
        ],
      ).filter((p) => p.startsWith("anchor:cottage-elda"));
      const fixed = problemsFor(
        [{ name: "zone:cottage-elda", x0: 23.7, y0: 8.5, x1: 31.5, y1: 13.5 }],
        [
          { name: "anchor:cottage-elda:1", x: 24.9, y: 9.5, facing: 270 },
          { name: "anchor:cottage-elda:2", x: 24.9, y: 12.5, facing: 270 },
        ],
      ).filter((p) => p.startsWith("anchor:cottage-elda"));
      return [
        {
          title: "Quantised bounds",
          text: "The optimiser stores a mesh's positions as normalised integers and moves the real size onto the node's scale. The checker divides by the integer range, then scales and moves, to get the zone's rectangle back.",
          code: ["tools/maps/scene-nodes.ts#sceneNodes"],
          show: lines(
            `accessor: ${show({ min: raw?.min, max: raw?.max })}`,
            `zone area (m): ${show(zone?.area)}`,
          ),
        },
        {
          title: "Facing is a compass bearing",
          text: "A door's or anchor's facing is a custom property in compass degrees (0 north, 90 east, 270 west), carried as glTF extras, so it means the same in Blender, glTF and Babylon.",
          code: ["tools/maps/scene-nodes.ts#sceneNodes"],
          show: show({ name: door?.name, at: door?.at, extras: door?.extras }),
        },
        {
          title: "Overlaps, crowding and duplicate names",
          text: "Zones may not overlap (one place at a time), anchors in a place stay 1.2 m apart, and a name Blender made unique by adding .001 is an error, not a second node.",
          code: ["src/game/map/checks/scene-rules.ts#checkScene"],
          show: lines(...crowded),
        },
        {
          title: "A doorstep anchor outside its zone",
          text: "Elda's door is in the end cell of a 5 m wall, so anchors 1.5 m either side of the door put one past the corner, outside the zone. The checker caught it in the real village.",
          code: ["src/game/map/checks/scene-rules.ts#checkScene"],
          show: lines(...outside),
        },
        {
          title: "The fix",
          text: "Anchors now go a fifth of the way in from each end of the door's wall, so both stand on the doorstep whatever cell the door is in.",
          code: ["src/game/map/checks/scene-rules.ts#checkScene"],
          show: fixed.length === 0 ? "no problems for Elda's doorstep anchors" : lines(...fixed),
        },
      ];
    },
    questions: [
      {
        q: "Why is an anchor's facing a custom property instead of the empty's rotation?",
        options: [
          "Blender empties can't rotate",
          "A compass number means the same in Blender (Z up), glTF (Y up) and Babylon (left-handed); a rotation would need converting between them",
          "Custom properties export faster",
        ],
        answer: 1,
        why: "Each tool has different axes. A plain compass bearing avoids getting the conversion wrong.",
      },
      {
        q: "Why does an indoor location's zone include its doorstep?",
        options: [
          "So its door and doorstep anchors, which stand outside the building, still count as being at the location",
          "To make the building look bigger",
          "Because zones must be square",
        ],
        answer: 0,
        why: "Villagers wait on the doorstep and go in through the door; both must be inside the zone, and on walkable ground, not inside the building's blocker.",
      },
    ],
  },
};
