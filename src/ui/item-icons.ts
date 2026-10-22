// Static imported URLs: Vite hashes and bundles every icon, with no runtime rendering or requests to another host.
const files = import.meta.glob<string>("../../assets/art/icons/*.png", {
  query: "?url",
  import: "default",
  eager: true,
});
const icons = new Map(
  Object.entries(files).map(([path, url]) => [
    `obj:${path
      .split("/")
      .at(-1)!
      .replace(/\.png$/, "")}`,
    url,
  ]),
);
/** Icon URL for a known object; unknown content has no icon. O(1). */
export function iconFor(objectId: string): string | undefined {
  return icons.get(objectId);
}
