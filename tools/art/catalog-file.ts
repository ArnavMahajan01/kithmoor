// Reading and writing assets/models/catalog.json from Node tools (spec 220c).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { CATALOG_VERSION, parseCatalog, serializeCatalog, type Catalog } from "@game/map/catalog";

export const CATALOG_FILE = "assets/models/catalog.json";

/** The catalog on disk, or an empty one if there is none yet. Throws if the file is broken. */
export function readCatalog(file = CATALOG_FILE): Catalog {
  if (!existsSync(file)) return { version: CATALOG_VERSION, models: [] };
  const parsed = parseCatalog(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.ok) throw new Error(`${file}:\n${parsed.error.join("\n")}`);
  return parsed.value;
}

export function writeCatalog(catalog: Catalog, file = CATALOG_FILE): void {
  writeFileSync(file, serializeCatalog(catalog));
}
