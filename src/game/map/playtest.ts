import type { AssetManifest } from "../assets/manifest";

/** Only an explicit dev draft basename can override the game's layout. Constant time/space. */
export function playtestManifest(
  manifest: AssetManifest,
  search: string,
  dev: boolean,
): AssetManifest {
  if (!dev) return manifest;
  const p = new URLSearchParams(search),
    draft = p.get("draft");
  if (p.get("layout") !== "draft" || !draft || !/^playtest-[a-z0-9-]+$/.test(draft))
    return manifest;
  return manifest.map((entry) =>
    entry.key === "village-layout"
      ? { ...entry, url: `/assets/maps/.drafts/${draft}.layout.json` }
      : entry,
  );
}

/** Draft ground files are dev-server assets, excluded from the production URL table. */
export function draftGroundUrl(file: string, dev: boolean): string | undefined {
  return dev && /^\.drafts\/playtest-[a-z0-9-]+\.ground\/(heights\.f32|paint\.u8)$/.test(file)
    ? `/assets/maps/${file}`
    : undefined;
}
