// Pure helpers behind `npm run art:build` and `npm run art:check` (spec 220c): which art scripts exist, the catalog
// entry for a built model, and the checks every entry must pass. No file access here, so it is tested directly.
import {
  triangleBudget,
  type Catalog,
  type CatalogEntry,
  type ModelCategory,
} from "@game/map/catalog";
import type { ModelMeasure } from "./measure-model";

/** The folders under tools/art/ that hold build scripts, and the category of what they build. */
export const ART_FOLDERS: Readonly<Record<string, ModelCategory>> = {
  buildings: "building",
  trees: "tree",
  plants: "plant",
  rocks: "rock",
  props: "prop",
  objects: "object",
  water: "water",
  paths: "path-piece",
  land: "land",
};

/** Our own scripted models are credited under this row of assets/CREDITS.md. */
export const ART_KIT_CREDIT = "Kithmoor art kit";
export const OWN_WORK = "own work";

export interface ArtScript {
  readonly key: string;
  readonly folder: string;
  readonly category: ModelCategory;
  /** Relative to the repo root. */
  readonly script: string;
}

/** Art scripts from file paths like `tools/art/buildings/build_cottage-mara.py`, sorted by key. Time O(N log N). */
export function artScripts(paths: readonly string[]): ArtScript[] {
  const found: ArtScript[] = [];
  for (const path of paths) {
    const match = /^tools\/art\/([a-z-]+)\/build_([a-z0-9][a-z0-9-]*)\.py$/.exec(path);
    if (!match) continue;
    const [, folder = "", key = ""] = match;
    const category = ART_FOLDERS[folder];
    if (category) found.push({ key, folder, category, script: path });
  }
  return found.sort((a, b) => a.key.localeCompare(b.key));
}

/** "cottage-mara" -> "Cottage Mara". */
export function displayName(key: string): string {
  return key
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** The catalog entry for a freshly built script model, keeping what a person set on the old one (name, tags). */
export function scriptEntry(
  art: ArtScript,
  measure: ModelMeasure,
  previous: CatalogEntry | undefined,
): CatalogEntry {
  return {
    key: art.key,
    name: previous?.name ?? displayName(art.key),
    file: `${art.category}/${art.key}.glb`,
    category: art.category,
    tags: previous?.tags ?? [],
    bounds: measure.bounds,
    triangles: measure.triangles,
    walkable: previous?.walkable ?? false,
    ...(measure.door ? { door: measure.door } : {}),
    source: { kind: "script", script: art.script },
    licence: OWN_WORK,
    credit: ART_KIT_CREDIT,
    ...(previous?.thumbnail ? { thumbnail: previous.thumbnail } : {}),
  };
}

/** The catalog with these entries added or replaced, by key. Time O(N + E). */
export function upsertEntries(catalog: Catalog, entries: readonly CatalogEntry[]): Catalog {
  const byKey = new Map(catalog.models.map((m) => [m.key, m]));
  for (const entry of entries) byKey.set(entry.key, entry);
  return { ...catalog, models: [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key)) };
}

/** The first cell of every table row in a markdown file (assets/CREDITS.md), the names entries credit. Time O(L). */
export function creditNames(markdown: string): Set<string> {
  const names = new Set<string>();
  for (const line of markdown.split("\n")) {
    const match = /^\|\s*([^|]+?)\s*\|/.exec(line);
    if (!match?.[1] || /^-+$/.test(match[1])) continue;
    names.add(match[1]);
  }
  return names;
}

export interface CatalogFacts {
  /** Whether a path (relative to the repo root) exists. */
  exists(path: string): boolean;
  /** The file's measure, or why it couldn't be measured. */
  measure(entry: CatalogEntry): ModelMeasure | string;
  readonly credits: ReadonlySet<string>;
}

const CM = 0.01;

/** Everything wrong with the catalog, one line each. Time O(N) plus measuring each file. */
export function checkCatalog(catalog: Catalog, facts: CatalogFacts): string[] {
  const problems: string[] = [];
  for (const entry of catalog.models) {
    const say = (what: string) => problems.push(`${entry.key}: ${what}`);
    const file = `assets/models/${entry.file}`;
    if (!facts.exists(file)) {
      say(`${file} is missing`);
      continue;
    }
    const measured = facts.measure(entry);
    if (typeof measured === "string") say(`can't be read: ${measured}`);
    else {
      if (measured.triangles !== entry.triangles)
        say(`has ${measured.triangles} triangles, the catalog says ${entry.triangles}`);
      const off = [...entry.bounds.min, ...entry.bounds.max].some(
        (v, i) => Math.abs(v - [...measured.bounds.min, ...measured.bounds.max][i]!) > CM,
      );
      if (off) say(`its size changed: rebuild it or update the catalog`);
    }
    const budget = triangleBudget(entry);
    if (entry.triangles > budget)
      say(`${entry.triangles} triangles is over the ${entry.category} budget of ${budget}`);
    if (!facts.credits.has(entry.credit))
      say(`credit "${entry.credit}" isn't a row in assets/CREDITS.md`);
    const source = entry.source;
    if (source.kind === "script" && !facts.exists(source.script))
      say(`its script ${source.script} is missing`);
    if (source.kind === "pack" && !facts.exists(`assets/third-party/${source.pack}`))
      say(`its pack assets/third-party/${source.pack} is missing`);
    if (source.kind === "import" && !facts.exists(source.original))
      say(`its original ${source.original} is missing`);
    if (entry.thumbnail && !facts.exists(`assets/models/${entry.thumbnail}`))
      say(`its thumbnail assets/models/${entry.thumbnail} is missing`);
  }
  return problems;
}
