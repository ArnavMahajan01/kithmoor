import { readFileSync } from "node:fs";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { Tools } from "@babylonjs/core/Misc/tools";
import type { Scene } from "@babylonjs/core/scene";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { MeshoptDecoder } from "meshoptimizer/decoder";
import { decodeGround, type GroundData } from "./ground";
import { layoutModels } from "./layout";
import type { AssetStore } from "../assets/asset-store";
import {
  CATALOG_KEY,
  GROUND_HEIGHTS_KEY,
  GROUND_PAINT_KEY,
  LAYOUT_KEY,
  parseLayoutVillage,
  type LayoutVillageData,
} from "./layout-village";

// Tests and Node tools only: loads real .glb files (assets/maps/village.glb, the model library) with Babylon's own glTF
// loader. Node can't load the meshopt decoder as a script the way the browser does (map/meshopt-decoder.ts), so the
// decoder comes from the npm package's ES module, set as the global Babylon expects, and Babylon's script loading is
// made a no-op.

let ready = false;

/** Lets Babylon's glTF loader read meshopt-compressed files in Node. Safe to call more than once. */
export function useMeshoptInNode(): void {
  if (ready) return;
  ready = true;
  // Babylon asks the decoder for Web Workers, which Node lacks; without them it decodes on this thread.
  (globalThis as { MeshoptDecoder?: unknown }).MeshoptDecoder = {
    ...MeshoptDecoder,
    useWorkers: () => {},
  };
  Tools.LoadBabylonScriptAsync = () => Promise.resolve();
  registerBuiltInLoaders();
}

/** Loads a .glb file from disk into an asset container (not added to the scene). */
export async function loadGlbFile(scene: Scene, path: string): Promise<AssetContainer> {
  useMeshoptInNode();
  const bytes = new Uint8Array(readFileSync(path));
  return LoadAssetContainerAsync(bytes, scene, { pluginExtension: ".glb" });
}

export async function loadVillageContainer(scene: Scene): Promise<AssetContainer> {
  return loadGlbFile(scene, "assets/maps/village.glb");
}

/** The village layout and the model catalog from disk, as the game reads them (spec 220d). */
export function readLayoutVillageFiles(
  layoutFile = "assets/maps/village.layout.json",
  catalogFile = "assets/models/catalog.json",
): LayoutVillageData {
  const parsed = parseLayoutVillage(
    readFileSync(layoutFile, "utf8"),
    readFileSync(catalogFile, "utf8"),
  );
  if (!parsed.ok) throw new Error(parsed.error.join("\n"));
  return parsed.value;
}

/** Loads every model a layout uses from assets/models/, keyed by catalog key. */
export async function loadLayoutModels(
  scene: Scene,
  data: LayoutVillageData,
): Promise<Map<string, AssetContainer>> {
  const containers = new Map<string, AssetContainer>();
  for (const key of layoutModels(data.layout)) {
    const entry = data.catalog.get(key);
    if (entry) containers.set(key, await loadGlbFile(scene, `assets/models/${entry.file}`));
  }
  return containers;
}

/** A layout's ground data from its two files (220k), or undefined if it has no ground. */
export function readGroundFiles(data: LayoutVillageData): GroundData | undefined {
  const g = data.layout.ground;
  if (!g) return undefined;
  const heights = readFileSync(`assets/maps/${g.heights}`);
  const paint = readFileSync(`assets/maps/${g.paint}`);
  const decoded = decodeGround(
    g,
    heights.buffer.slice(heights.byteOffset, heights.byteOffset + heights.byteLength),
    paint.buffer.slice(paint.byteOffset, paint.byteOffset + paint.byteLength),
  );
  if (!decoded.ok) throw new Error(decoded.error);
  return decoded.value;
}

/** Puts the layout village's texts, models and ground in an asset store, as the loading state leaves them (220d). */
export async function storeLayoutVillage(assets: AssetStore, scene: Scene): Promise<void> {
  assets.setText(LAYOUT_KEY, readFileSync("assets/maps/village.layout.json", "utf8"));
  assets.setText(CATALOG_KEY, readFileSync("assets/models/catalog.json", "utf8"));
  const data = readLayoutVillageFiles();
  for (const [key, container] of await loadLayoutModels(scene, data))
    assets.setModel(key, container);
  const g = data.layout.ground;
  if (!g) return;
  const bytes = (path: string) => {
    const b = readFileSync(`assets/maps/${path}`);
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
  assets.setBinary(GROUND_HEIGHTS_KEY, bytes(g.heights));
  assets.setBinary(GROUND_PAINT_KEY, bytes(g.paint));
}
