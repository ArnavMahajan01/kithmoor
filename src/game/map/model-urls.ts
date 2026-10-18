// Where each model file in assets/models/ is served from (spec 220d). Vite copies every model into the build with a
// content hash, so a catalog entry's `file` is looked up here rather than built into a path by hand.
const URLS = import.meta.glob<string>("../../../assets/models/**/*.glb", {
  query: "?url",
  import: "default",
  eager: true,
});

const PREFIX = "../../../assets/models/";
const BY_FILE = new Map(
  Object.entries(URLS).map(([path, url]) => [path.slice(PREFIX.length), url]),
);

/** The url of a catalog file (relative to assets/models/), or undefined if there is no such file. */
export function modelUrl(file: string): string | undefined {
  return BY_FILE.get(file);
}

// The ground's binary files beside each layout (spec 220k), by path relative to assets/maps/.
const GROUND_URLS = import.meta.glob<string>("../../../assets/maps/**/*.{f32,u8}", {
  query: "?url",
  import: "default",
  eager: true,
});
const MAPS_PREFIX = "../../../assets/maps/";
const GROUND_BY_FILE = new Map(
  Object.entries(GROUND_URLS).map(([path, url]) => [path.slice(MAPS_PREFIX.length), url]),
);

/** The url of a ground file named in a layout (relative to assets/maps/), or undefined. */
export function groundUrl(file: string): string | undefined {
  return GROUND_BY_FILE.get(file);
}
