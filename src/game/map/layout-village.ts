import { resolvePrefabs, type Prefab } from "./prefabs";
import { err, ok, type Result } from "@shared/result";
import type { AssetEntry } from "../assets/manifest";
import type { AssetStore } from "../assets/asset-store";
import { catalogIndex, parseCatalog, type CatalogEntry } from "./catalog";
import { layoutModels, parseLayout, type MapLayout } from "./layout";

// The village's layout and the model catalog as the game loads them (spec 220d): both arrive as text through the
// manifest; this reads them, and lists the models the layout uses as a second manifest for the loading state.

export const LAYOUT_KEY = "village-layout";
export const CATALOG_KEY = "model-catalog";
export const GROUND_HEIGHTS_KEY = "ground-heights";
export const GROUND_PAINT_KEY = "ground-paint";

export interface LayoutVillageData {
  readonly layout: MapLayout;
  readonly catalog: ReadonlyMap<string, CatalogEntry>;
}

function json(text: string, what: string): Result<unknown, string[]> {
  try {
    return ok(JSON.parse(text) as unknown);
  } catch (error) {
    return err([
      `${what} isn't valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    ]);
  }
}

/** The layout and catalog from their texts, or why not. Time O(N). */
export function parseLayoutVillage(
  layoutText: string,
  catalogText: string,
  prefabs: ReadonlyMap<string, Prefab> = new Map(),
): Result<LayoutVillageData, string[]> {
  const layoutJson = json(layoutText, "the village layout");
  if (!layoutJson.ok) return layoutJson;
  const catalogJson = json(catalogText, "the model catalog");
  if (!catalogJson.ok) return catalogJson;
  const layout = parseLayout(layoutJson.value);
  if (!layout.ok) return err(layout.error.map((e) => `village layout: ${e}`));
  const catalog = parseCatalog(catalogJson.value);
  if (!catalog.ok) return err(catalog.error.map((e) => `model catalog: ${e}`));
  return ok({
    layout: resolvePrefabs(layout.value, prefabs),
    catalog: catalogIndex(catalog.value),
  });
}

/** The layout village from the asset store, null if the manifest had no layout. */
export function readLayoutVillage(
  assets: AssetStore,
  prefabs: ReadonlyMap<string, Prefab> = new Map(),
): Result<LayoutVillageData, string[]> | null {
  if (!assets.hasText(LAYOUT_KEY) || !assets.hasText(CATALOG_KEY)) return null;
  return parseLayoutVillage(assets.text(LAYOUT_KEY), assets.text(CATALOG_KEY), prefabs);
}

/**
 * The models a layout uses, as manifest entries keyed by catalog key, plus its ground's two files (220k), and the
 * keys that have no catalog entry or no file. Time O(N log N).
 */
export function layoutModelManifest(
  data: LayoutVillageData,
  url: (file: string) => string | undefined,
  groundFile: (file: string) => string | undefined = () => undefined,
): { entries: AssetEntry[]; missing: string[] } {
  const entries: AssetEntry[] = [];
  const missing: string[] = [];
  for (const key of layoutModels(data.layout)) {
    const entry = data.catalog.get(key);
    const found = entry && url(entry.file);
    if (found) entries.push({ key, kind: "model", url: found });
    else missing.push(key);
  }
  const ground = data.layout.ground;
  if (ground) {
    for (const [key, file] of [
      [GROUND_HEIGHTS_KEY, ground.heights],
      [GROUND_PAINT_KEY, ground.paint],
    ] as const) {
      const found = groundFile(file);
      if (found) entries.push({ key, kind: "binary", url: found });
      else missing.push(file);
    }
  }
  return { entries, missing };
}
