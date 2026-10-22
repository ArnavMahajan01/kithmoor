import { ICON_NAMES, type IconName } from "./icon-names";

// Icon urls (spec 262b): vector icons recoloured to the palette (assets/art/ui/icons/), imported as static urls so
// Vite hashes and bundles each one. Code asks for an icon by name and tone, never by file, so an icon can be replaced
// by our own art without touching a component.

export type IconTone = "gold" | "ink";

const files = import.meta.glob<string>("../../assets/art/ui/icons/*/*.svg", {
  query: "?url",
  import: "default",
  eager: true,
});

const urls = new Map<string, string>();
for (const [path, url] of Object.entries(files)) {
  const [tone, file] = path.split("/").slice(-2) as [string, string];
  urls.set(`${tone}/${file.replace(/\.svg$/, "")}`, url);
}

/** The url of an icon in a tone: `gold` for ink panels, `ink` for parchment. O(1). */
export function iconUrl(name: IconName, tone: IconTone = "gold"): string | undefined {
  return urls.get(`${tone}/${name}`);
}

export { ICON_NAMES };
export type { IconName };
