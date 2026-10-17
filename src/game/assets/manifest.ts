import crateUrl from "../../../assets/art/props/crate.glb?url";

// One list of everything the loading state loads (spec 212). Urls are imported so Vite copies each file into the
// build with a content hash; nothing loads from someone else's server. Models are self-contained `.glb` files
// (textures embedded by glTF Transform); edited copies live in `assets/art/`, unmodified packs in
// `assets/third-party/` (the `asset-licensing` skill).

export type AssetKind = "model" | "texture" | "environment" | "audio";

export interface AssetEntry {
  /** How the game asks for it, e.g. `assets.model("crate")`. Unique in the manifest. */
  readonly key: string;
  readonly kind: AssetKind;
  readonly url: string;
}

export type AssetManifest = readonly AssetEntry[];

export const MANIFEST = [
  // The test model: Kenney Survival Kit `box.glb` (CC0), its texture embedded (assets/art/props/NOTES.md).
  { key: "crate", kind: "model", url: crateUrl },
] as const satisfies AssetManifest;

/** The keys of one kind in a manifest, so `assets.model("crat")` is a type error. */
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
