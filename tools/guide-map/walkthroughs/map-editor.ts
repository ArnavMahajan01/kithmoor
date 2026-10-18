// Walkthroughs for guides/15b-map-editor/: the real layout, catalog and layout-scene code on Babylon's NullEngine, with
// two tiny models built here in asset containers (the real files need a file read or the network).

import "@babylonjs/core/Materials/standardMaterial";
import { AssetContainer } from "@babylonjs/core/assetContainer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Ray } from "@babylonjs/core/Culling/ray";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Scene } from "@babylonjs/core/scene";
import { catalogIndex, parseCatalog, triangleBudget, type CatalogEntry } from "@game/map/catalog";
import {
  checkLayoutModels,
  markerNodeName,
  parseLayout,
  serializeLayout,
  type MapLayout,
} from "@game/map/layout";
import { createLayoutScene, itemMatrix } from "@game/map/layout-scene";
import { layoutModelManifest } from "@game/map/layout-village";
import { align, distribute, yawTowards } from "../../editor/state/arrange";
import {
  copySelection,
  deleteChanges,
  expandTogether,
  pasteChanges,
} from "../../editor/state/clipboard";
import { changeCommand } from "../../editor/state/commands";
import {
  paintDab,
  eraseDab,
  bake,
  absorb,
  DEFAULT_SCATTER,
  seededRandom,
} from "../../editor/state/scatter";
import { markerRequirements } from "../../editor/state/markers";
import { placePrefab, selectionPrefab, resolvePrefabs, unlinkPrefab } from "@game/map/prefabs";
import { EditorStore } from "../../editor/state/store";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

const entry = (
  key: string,
  category: CatalogEntry["category"],
  triangles: number,
): CatalogEntry => ({
  key,
  name: key,
  file: `${category}/${key}.glb`,
  category,
  tags: [],
  bounds: { min: [-1, 0, -1], max: [1, 3, 1] },
  triangles,
  walkable: false,
  source: { kind: "script", script: `tools/art/x/build_${key}.py` },
  licence: "own work",
  credit: "Kithmoor art kit",
});

const CATALOG = {
  version: 1,
  models: [entry("hut", "building", 12_000), entry("oak", "tree", 900)],
};

/** A small layout, as a person would write it: a hut, three oaks in a group, a zone and a door. */
const LAYOUT_JSON = {
  version: 1,
  name: "tiny",
  items: [
    { id: "hut-1", model: "hut", position: [0, 0, 0], yaw: 180 },
    { id: "oak-1", model: "oak", position: [6, 0, 2], group: "trees" },
    { id: "oak-2", model: "oak", position: [8, 0, -3], yaw: 37.123456, group: "trees" },
    { id: "oak-3", model: "oak", position: [-7, 0, 4], scale: [1.3, 1.3, 1.3], group: "trees" },
  ],
  groups: [{ id: "trees", name: "Trees" }],
  markers: [
    { id: "zone-hut", kind: "zone", location: "hut", position: [0, 0, -1], size: [6, 3, 8] },
    { id: "door-hut", kind: "door", location: "hut", position: [0, 0, 3.2], facing: 0 },
  ],
};

/** Two models in containers, as the loader would hand them over: a box hut and a cylinder tree. */
function models(scene: Scene): Map<string, AssetContainer> {
  const made = new Map<string, AssetContainer>();
  for (const [key, mesh] of [
    ["hut", CreateBox("hut-walls", { width: 4, height: 3, depth: 5 }, scene)],
    ["oak", CreateCylinder("oak-trunk", { diameterTop: 0, diameterBottom: 2, height: 4 }, scene)],
  ] as const) {
    const container = new AssetContainer(scene);
    container.meshes.push(mesh);
    container.removeAllFromScene();
    made.set(key, container);
  }
  return made;
}

function parsedLayout(): MapLayout {
  const parsed = parseLayout(LAYOUT_JSON);
  if (!parsed.ok) throw new Error(parsed.error.join("\n"));
  return parsed.value;
}

export const MAP_EDITOR: Walkthroughs = {
  "15b-map-editor/04-edit-the-village.md": {
    intro: "Check content marker counts, then place and update a linked yard and unlink it.",
    run() {
      const layout = parsedLayout();
      const requirements = markerRequirements(layout);
      const prefab = selectionPrefab(layout, ["hut-1", "oak-1"], "yard", "Yard", [0, 0, 0]);
      const placed = placePrefab(prefab, "yard-1", {
        position: [10, 0, 20],
        yaw: 90,
        scale: [1, 1, 1],
      });
      const updated = resolvePrefabs(
        placed,
        new Map([
          [
            "yard",
            {
              ...prefab,
              layout: {
                ...prefab.layout,
                items: prefab.layout.items.map((i) => ({ ...i, name: "Updated" })),
              },
            },
          ],
        ]),
      );
      const unlinked = unlinkPrefab(updated, "yard-1");
      return [
        {
          title: "Content sets marker requirements",
          text: "Outdoor locations need four anchors, indoor ones two; slots depend on initial objects and spare capacity.",
          code: ["tools/editor/state/markers.ts#markerRequirements"],
          show: show(requirements.filter((r) => r.location === "well")),
        },
        {
          title: "A prefab holds local positions",
          text: "Selected models become a reusable definition about a pivot.",
          code: ["src/game/map/prefabs.ts#selectionPrefab"],
          show: show(prefab.layout.items.map((i) => [i.id, i.position])),
        },
        {
          title: "Placement gives members fresh names",
          text: "Each linked placement namespaces member ids and applies the pivot transform.",
          code: ["src/game/map/prefabs.ts#placePrefab"],
          show: show(placed.items.map((i) => [i.id, i.position])),
        },
        {
          title: "Definitions update linked copies",
          text: "The copy keeps its placement while a changed definition replaces its members.",
          code: ["src/game/map/prefabs.ts#resolvePrefabs"],
          show: show(updated.items.map((i) => [i.id, i.name])),
        },
        {
          title: "Unlink preserves independent members",
          text: "The group and its objects remain, with prefab links removed.",
          code: ["src/game/map/prefabs.ts#unlinkPrefab"],
          show: show(unlinked.items.map((i) => [i.id, i.prefab ?? "independent"])),
        },
      ];
    },
    questions: [
      {
        q: "What does Play use when edits are unsaved?",
        options: [
          "The last saved village",
          "An isolated draft including ground arrays",
          "A screenshot",
        ],
        answer: 1,
        why: "Play snapshots current layout and ground without changing the village file.",
      },
      {
        q: "What happens after Unlink?",
        options: [
          "The models disappear",
          "The group remains independently editable",
          "The definition is deleted",
        ],
        answer: 1,
        why: "Unlink removes the link while preserving the placed group and members.",
      },
    ],
  },
  "15b-map-editor/03-painting-the-village.md": {
    intro: "Paint a small meadow, then bake and absorb it using the real brush maths.",
    run() {
      const world = { heightAt: () => 0, blocked: () => false };
      const layer = paintDab(
        { id: "meadow", name: "Meadow", models: ["oak"], instances: [] },
        0,
        0,
        { ...DEFAULT_SCATTER, clumping: 0 },
        world,
        seededRandom(3),
      );
      const baked = bake(layer, 0, 0, 2, new Set(), new Map());
      const back = absorb(baked.layer, baked.items);
      return [
        {
          title: "A disc fills towards its density",
          text: "Spacing and the noise mask decide which candidates become copies.",
          code: ["tools/editor/state/scatter.ts#paintDab"],
          show: `${layer.instances.length / 6} copies`,
        },
        {
          title: "Erase removes copies inside a disc",
          text: "Outside copies stay in their layer.",
          code: ["tools/editor/state/scatter.ts#eraseDab"],
          show: `${eraseDab(layer, 0, 0, 2).instances.length / 6} remain`,
        },
        {
          title: "Bake makes individual items",
          text: "Every baked copy gets a fresh id and keeps its transform.",
          code: ["tools/editor/state/scatter.ts#bake"],
          show: show(baked.items.map((i) => i.id)),
        },
        {
          title: "Absorb puts upright items back",
          text: "Uniformly scaled items can return to the compact layer.",
          code: ["tools/editor/state/scatter.ts#absorb"],
          show: `${back.layer.instances.length / 6} copies again`,
        },
      ];
    },
    questions: [
      {
        q: "Does moving a river change the painted ground file?",
        options: ["Yes", "No, features carve a copy", "Only on High graphics"],
        answer: 1,
        why: "The editable height and paint data remains separate from rendered features.",
      },
      {
        q: "How many meshes are created for 5,000 copies of one plant?",
        options: ["5,000", "Shared template meshes with thin instances", "One per brush dab"],
        answer: 1,
        why: "Copies use matrix buffers rather than individual meshes.",
      },
    ],
  },
  "15b-map-editor/00-overview.md": {
    intro:
      "A tiny village as data: a hut and three oaks in a layout, two models in a catalog, and what each is checked for.",
    run() {
      const layout = parsedLayout();
      const catalog = parseCatalog(CATALOG);
      const keys = catalog.ok ? new Set(catalog.value.models.map((m) => m.key)) : new Set<string>();
      return [
        {
          title: "A layout is a list of placed models",
          text: "Each item names a catalog model and where it stands: x east, y up, z north, in metres, with a compass yaw.",
          code: ["src/game/map/layout.ts#parseLayout"],
          show: show(layout.items.map((i) => [i.id, i.model, i.position, i.yaw])),
        },
        {
          title: "Markers are the names the game reads",
          text: "Zones, doors, anchors and the rest are markers in the same file; each becomes a node named by the scene conventions.",
          code: ["src/game/map/layout.ts#markerNodeName"],
          show: show(layout.markers.map(markerNodeName)),
        },
        {
          title: "The catalog says what each model is",
          text: "Its file, category, size, triangles, source and licence; each category has a triangle budget.",
          code: ["src/game/map/catalog.ts#parseCatalog", "src/game/map/catalog.ts#triangleBudget"],
          show: catalog.ok
            ? lines(
                ...catalog.value.models.map(
                  (m) =>
                    `${m.key}: ${m.category}, ${m.triangles} of ${triangleBudget(m)} triangles, ${m.licence}`,
                ),
              )
            : catalog.error.join("\n"),
        },
        {
          title: "Every model the layout uses must be in the catalog",
          text: "A layout naming a model the catalog doesn't have is caught before anything loads.",
          code: ["src/game/map/layout.ts#checkLayoutModels"],
          show: `missing: ${show(checkLayoutModels(layout, keys))}; with "oak" gone: ${show(checkLayoutModels(layout, new Set(["hut"])))}`,
        },
      ];
    },
    questions: [
      {
        q: "Which way is north in a layout file?",
        options: ["-z", "+z", "+x"],
        answer: 1,
        why: "x is east, y is up and z is north; yaw is a compass bearing.",
      },
      {
        q: "Where does a model's licence live?",
        options: [
          "In the layout, on every item",
          "In the catalog entry, with its source and its credit row",
          "Nowhere: our models don't need one",
        ],
        answer: 1,
        why: "The catalog records each model's source, licence and credit; `npm run art:check` checks the credit is in assets/CREDITS.md.",
      },
    ],
  },
  "15b-map-editor/01-the-layout-village.md": {
    intro:
      "The tiny layout goes into a scene: one template per model, one thin instance per copy, markers as named nodes, then one oak moved and one removed.",
    run() {
      const layout = parsedLayout();
      const catalog = parseCatalog(CATALOG);
      const index = catalog.ok ? catalogIndex(catalog.value) : new Map<string, CatalogEntry>();
      const scene = new Scene(new NullEngine());
      const containers = models(scene);
      const text = serializeLayout(layout);
      const second = text.split("\n").find((l) => l.includes("oak-2")) ?? "";
      const manifest = layoutModelManifest(
        { layout, catalog: index },
        (file) => `/assets/models/${file}`,
      );

      const built = createLayoutScene(scene, layout, {
        catalog: index,
        models: (key) => containers.get(key),
        pickable: true,
      });
      const templates = scene.meshes
        .filter((m) => m.name.startsWith("model:"))
        .map((m) => `${m.name}: ${(m as Mesh).thinInstanceCount} instance(s)`);
      const village = built.village;
      const markerNames = Object.values(village.markers)
        .flat()
        .map((m) => m.name);
      const south = Vector3.TransformCoordinates(
        new Vector3(0, 0, -1),
        itemMatrix({ ...layout.items[0]! }),
      );

      const oak = layout.items[1]!;
      built.setItem({ ...oak, position: [20, 0, 20] });
      built.refreshBounds();
      const pick = scene.pickWithRay(new Ray(new Vector3(20, 10, 20), new Vector3(0, -1, 0), 20));
      const picked = pick ? built.itemAt(pick) : null;
      built.removeItem("oak-3");
      const oaksAfter = scene.meshes.filter((m) => m.name.startsWith("model:oak"));
      const after = oaksAfter.map((m) => (m as Mesh).thinInstanceCount);
      village.remove();
      const left = scene.meshes.length;
      scene.dispose();
      return [
        {
          title: "Written one entry per line",
          text: "serializeLayout keeps a fixed key order, leaves defaults out and rounds to the millimetre, so a diff shows exactly what moved.",
          code: ["src/game/map/layout.ts#serializeLayout"],
          show: second.trim(),
        },
        {
          title: "Only the models the layout uses are loaded",
          text: "The loading state's second pass gets one model entry per catalog key the layout names.",
          code: ["src/game/map/layout-village.ts#layoutModelManifest"],
          show: show(manifest.entries.map((e) => [e.key, e.url])),
        },
        {
          title: "One template per model, one thin instance per copy",
          text: "Each model's meshes are copied once and baked; every placed copy is a thin instance on them, so three oaks are one oak drawn three times.",
          code: ["src/game/map/layout-scene.ts#createLayoutScene"],
          show: lines(...templates),
        },
        {
          title: "Yaw turns clockwise, like a compass",
          text: "itemMatrix composes scale, rotation and position. The hut stands at yaw 180, so a point 1 m south of its centre ends up 1 m north.",
          code: ["src/game/map/layout-scene.ts#itemMatrix"],
          show: `the hut's south point lands at ${show(south.asArray().map((n) => Math.round(n * 100) / 100))}`,
        },
        {
          title: "Markers become the nodes the game reads",
          text: "The zone is a hidden box standing on the ground, the door a point; a layout village reads exactly like a .glb one. North is +Z.",
          code: ["src/game/map/layout.ts#markerNodeName"],
          show: `${show(markerNames)}, north ${show(village.north.asArray())}`,
        },
        {
          title: "One copy moved, one removed, one picked",
          text: "setItem moves an instance in place; removeItem moves the last instance into the gap; itemAt names the item a ray hit.",
          code: [
            "src/game/map/layout-scene.ts#createLayoutScene",
            "src/game/map/layout-scene.ts#itemMatrix",
          ],
          show: lines(
            `picked at (20, 20): ${show(picked)}`,
            `oak instances after removing oak-3: ${show(after)}`,
            `meshes left after remove(): ${left}`,
          ),
        },
      ];
    },
    questions: [
      {
        q: "Why is each placed model a thin instance rather than its own mesh?",
        options: [
          "Thin instances look better",
          "A model placed 200 times is still one draw call per material",
          "Babylon can't copy meshes",
        ],
        answer: 1,
        why: "Thin instances draw every copy of a template in one call; only their matrices differ.",
      },
      {
        q: "Why does the bake call flipFaces afterwards?",
        options: [
          "To make the models double-sided",
          "The root's mirror makes the bake flip the winding, but with the mirror baked in the original winding is the one facing out",
          "To turn the model to face south",
        ],
        answer: 1,
        why: "The loaded mesh was drawn with the mirror in its world matrix, which Babylon draws with the culling reversed; once baked, the original winding faces out. Without the flip the village showed its insides and went dark.",
      },
      {
        q: "How does removing one copy work?",
        options: [
          "The whole buffer is rebuilt",
          "The last instance moves into the gap and the count drops by one",
          "The copy is scaled to zero",
        ],
        answer: 1,
        why: "Instances can't be cut out of the middle of a buffer, so InstanceSet swaps the last one in: O(1).",
      },
    ],
  },
  "15b-map-editor/02-the-editor.md": {
    intro:
      "The editor's store at work on the tiny layout: a move, a paste, a delete and undo, a building that moves as one, and a row lined up and spaced.",
    run() {
      const layout = parsedLayout();
      const withHouse: MapLayout = {
        ...layout,
        groups: [...layout.groups, { id: "hut-group", name: "Hut", together: true }],
        items: layout.items.map((i) =>
          i.id === "hut-1" || i.id === "oak-3" ? { ...i, group: "hut-group" } : i,
        ),
      };
      const store = new EditorStore(withHouse);
      const oak = store.layout.items.find((i) => i.id === "oak-1")!;
      const move = changeCommand(store.layout, "Move", {
        items: [{ ...oak, position: [10, 0, 2] }],
      });
      store.run(move);
      const afterMove = store.layout.items.find((i) => i.id === "oak-1")!.position;
      const dirtyAfterMove = store.dirty;

      const { changes, ids } = pasteChanges(
        store.layout,
        copySelection(store.layout, ["oak-2"]),
        [1, -1],
      );
      store.run(changeCommand(store.layout, "Paste", changes));
      const order = () => store.layout.items.map((i) => i.id);
      const beforeDelete = order();
      store.run(changeCommand(store.layout, "Delete", deleteChanges(store.layout, ["oak-2"])));
      const afterDelete = order();
      store.undo();
      const afterUndo = order();

      const clicked = expandTogether(store.layout, ["hut-1"], new Set());
      const row = distribute(
        align(
          store.layout.items.filter((i) => i.model === "oak"),
          "z",
        ),
        "x",
      );
      const facing = yawTowards([10, 0], [0, 0]);
      store.undoTo(0);
      return [
        {
          title: "A move is a command with two patches",
          text: "changeCommand reads the oak as it was into `before` and puts the moved one in `after`; the store applies `after`.",
          code: ["tools/editor/state/commands.ts#changeCommand"],
          show: lines(
            `before: ${show(move.before.items?.get("oak-1")?.position)}`,
            `after:  ${show(afterMove)}`,
            `unsaved after the move: ${dirtyAfterMove}`,
          ),
        },
        {
          title: "Pasting gives fresh ids",
          text: "copySelection takes the oak; pasteChanges moves the copy a little and names it with the smallest unused number.",
          code: [
            "tools/editor/state/clipboard.ts#copySelection",
            "tools/editor/state/clipboard.ts#pasteChanges",
            "tools/editor/state/clipboard.ts#freshId",
          ],
          show: `pasted as ${show(ids)}`,
        },
        {
          title: "Undoing a delete puts it back where it stood",
          text: "The delete's patch remembers each removed entry's place in its list, so the undo restores the file line for line.",
          code: ["tools/editor/state/commands.ts#applyPatch"],
          show: lines(
            `before: ${show(beforeDelete)}`,
            `deleted: ${show(afterDelete)}`,
            `undone: ${show(afterUndo)}`,
          ),
        },
        {
          title: "A building moves as one",
          text: "The hut and an oak beside it are in a group that moves together, so a click on the hut in the view selects both; a double-click would enter the group.",
          code: ["tools/editor/state/clipboard.ts#expandTogether"],
          show: `a click on hut-1 selects ${show(clicked)}`,
        },
        {
          title: "Arranging a row",
          text: "align puts the oaks on one north–south position; distribute spaces them evenly east–west between the first and last.",
          code: ["tools/editor/state/arrange.ts#align", "tools/editor/state/arrange.ts#distribute"],
          show: show(row.map((i) => [i.id, i.position])),
        },
        {
          title: "Facing a point",
          text: "At yaw θ a model's front points along (−sin θ, −cos θ), so a house 10 m east of the square turns to 90° to face it.",
          code: ["tools/editor/state/arrange.ts#yawTowards"],
          show: `yaw ${facing}°`,
        },
      ];
    },
    questions: [
      {
        q: "How does a panel change the layout?",
        options: [
          "It edits the layout object directly",
          "It runs a command through the store; the viewport and panels follow the store",
          "It writes the file and reloads",
        ],
        answer: 1,
        why: "Every change is a command with `before` and `after` patches, which is what makes undo work for every kind of edit.",
      },
      {
        q: "Why does a click on a tree take one tree, but a click on the chapel take the whole chapel?",
        options: [
          "Trees are smaller",
          "The chapel's group moves as one (`together`); the Trees group is only a folder",
          "The chapel is locked",
        ],
        answer: 1,
        why: "expandTogether widens a click to the outermost group that moves as one, unless it was entered with a double-click.",
      },
    ],
  },
};
