import { audioAssetKey, audioAssetUrl } from "../audio/assets";
import catalogUrl from "../../../assets/models/catalog.json?url";
import villageLayoutUrl from "../../../assets/maps/village.layout.json?url";
import villagerPipUrl from "../../../assets/art/characters/villager-pip.glb?url";
import playerUrl from "../../../assets/art/characters/reference-humans/cloaked-traveler.glb?url";
import villagerEldaUrl from "../../../assets/art/characters/villager-elda.glb?url";
import villagerMaraUrl from "../../../assets/art/characters/villager-mara.glb?url";
import villagerTomUrl from "../../../assets/art/characters/reference-humans/woodcutter.glb?url";

// One list of everything the loading state loads (spec 212). Urls are imported so Vite copies each file into the
// build with a content hash; nothing loads from someone else's server. Models are self-contained `.glb` files
// (textures embedded by glTF Transform); scenes in `assets/maps/`, edited copies in `assets/art/`, unmodified
// packs in `assets/third-party/` (the `asset-licensing` skill). The first test model, the crate (spec 212), made way
// for the village (spec 219), and the village's single `.glb` for its layout file and the model catalog (spec 220d):
// the models a layout uses are loaded in a second pass (`layoutModelManifest`), from assets/models/.

export type AssetKind = "model" | "texture" | "environment" | "audio" | "text" | "binary";

export interface AssetEntry {
  /** How the game asks for it, e.g. `assets.model("village")`. Unique in the manifest. */
  readonly key: string;
  readonly kind: AssetKind;
  readonly url: string;
}

export type AssetManifest = readonly AssetEntry[];

const OBJECT_URLS = import.meta.glob<string>("../../../assets/art/objects/*.glb", {
  query: "?url", import: "default", eager: true,
});
export const OBJECT_MANIFEST: AssetManifest = Object.entries(OBJECT_URLS).map(([path, url]) => ({
  key: path.split("/").at(-1)!.replace(/\.glb$/, ""), kind: "model", url,
}));

export const AUDIO_MANIFEST: AssetManifest = (["river", "birds", "crickets", "tavern", "music-day", "music-night", "ui-click", "panel-open", "panel-close", "new-clue", "pickup", "speech-blip"] as const).map((id) => ({ key: audioAssetKey(id), kind: "audio", url: audioAssetUrl(id) }));

export const MANIFEST = [
  ...OBJECT_MANIFEST,
  ...AUDIO_MANIFEST,
  { key: "player", kind: "model", url: playerUrl },
  // Villagers (spec 238), by the `look.modelKey` on their profiles in src/content/npcs.
  { key: "villager-mara", kind: "model", url: villagerMaraUrl },
  { key: "villager-tom", kind: "model", url: villagerTomUrl },
  { key: "villager-elda", kind: "model", url: villagerEldaUrl },
  { key: "villager-pip", kind: "model", url: villagerPipUrl },
  // The village as data (spec 220d): edited in the map editor, read by map/layout-village.ts.
  { key: "village-layout", kind: "text", url: villageLayoutUrl },
  // Every placeable model, its file and size (spec 220c).
  { key: "model-catalog", kind: "text", url: catalogUrl },
] as const satisfies AssetManifest;

/** The keys of one kind in a manifest, so `assets.model("vilage")` is a type error. */
export type AssetKey<M extends AssetManifest, K extends AssetKind> = Extract<
  M[number],
  { kind: K }
>["key"];

export type ModelKey = AssetKey<typeof MANIFEST, "model">;

/** Two entries with one key would make one of them unreachable. Time O(N), space O(N). */
export function duplicateKeys(manifest: AssetManifest): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const entry of manifest) {
    if (seen.has(entry.key)) duplicates.add(entry.key);
    seen.add(entry.key);
  }
  return [...duplicates];
}
