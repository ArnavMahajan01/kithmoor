import { err, ok, type Result } from "@shared/result";
import { z } from "zod";

// The model library (spec 220c): every model the map editor can place, in assets/models/catalog.json, with its size,
// where it came from and its licence. `npm run art:build` and the editor's import (220j) write it; `npm run art:check`
// checks it. Sizes are in the layout's axes (x east, y up, z north; layout.ts), measured from the optimised file.

export const CATALOG_VERSION = 1;

export const MODEL_CATEGORIES = [
  "building",
  "building-piece",
  "tree",
  "plant",
  "rock",
  "prop",
  "object",
  "water",
  "path-piece",
  "land",
] as const;
export type ModelCategory = (typeof MODEL_CATEGORIES)[number];

/**
 * Most triangles a model of each category may have (the budgets in the art brief's STYLE.md). A building tagged
 * `hero` (the tavern, the chapel) may have up to 120,000. `land` is the whole old village ground, placed once.
 */
export const TRIANGLE_BUDGETS: Readonly<Record<ModelCategory, number>> = {
  building: 70_000,
  "building-piece": 4_000,
  tree: 15_000,
  plant: 3_000,
  rock: 3_000,
  prop: 4_000,
  object: 2_000,
  water: 20_000,
  "path-piece": 4_000,
  land: 200_000,
};
export const HERO_BUDGET = 120_000;

export function triangleBudget(entry: Pick<CatalogEntry, "category" | "tags">): number {
  // The supplied batch B river-piece brief allows 20k for bridge geometry; ordinary path pieces stay at 4k.
  if (entry.category === "path-piece" && entry.tags.includes("bridge")) return 20_000;
  return entry.category === "building" && entry.tags.includes("hero")
    ? HERO_BUDGET
    : TRIANGLE_BUDGETS[entry.category];
}

const finite = z.number().finite();
const Vec3 = z.tuple([finite, finite, finite]);
const Part = z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, "use lowercase letters, digits, _ and -");

const SourceSchema = z.discriminatedUnion("kind", [
  /** Built by one of our art scripts (tools/art), "own work". */
  z.object({ kind: z.literal("script"), script: z.string().min(1) }).strict(),
  /** A file from a downloaded pack, kept unmodified in assets/third-party/<pack>/. */
  z.object({ kind: z.literal("pack"), pack: z.string().min(1), file: z.string().min(1) }).strict(),
  /** A file imported in the editor (220j); the original is kept in assets/third-party/. */
  z.object({ kind: z.literal("import"), original: z.string().min(1) }).strict(),
]);

const CatalogEntrySchema = z
  .object({
    key: Part,
    /** What the editor shows. */
    name: z.string().min(1),
    /** Relative to assets/models/. */
    file: z.string().regex(/^[a-z0-9][a-z0-9_/-]*\.glb$/),
    category: z.enum(MODEL_CATEGORIES),
    tags: z.array(z.string().min(1)).default([]),
    /** The model's bounds as authored (yaw 0), in metres: x east, y up, z north. */
    bounds: z.object({ min: Vec3, max: Vec3 }).strict(),
    triangles: z.number().int().min(0),
    /** Where its front door is, relative to its origin (layout axes), from the model's `door` empty. */
    door: Vec3.optional(),
    /** People can walk on it (bridge decks, jetties, stepping stones). */
    walkable: z.boolean().default(false),
    source: SourceSchema,
    /** As stated where it came from: "own work", "CC0 1.0", "CC BY 4.0", … */
    licence: z.string().min(1),
    /** The first cell of its row in assets/CREDITS.md. */
    credit: z.string().min(1),
    /** Relative to assets/models/ (220i). */
    thumbnail: z.string().optional(),
  })
  .strict();

const CatalogSchema = z
  .object({
    version: z.literal(CATALOG_VERSION),
    models: z.array(CatalogEntrySchema),
  })
  .strict();

export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;
export type Catalog = z.infer<typeof CatalogSchema>;
export type ModelSource = z.infer<typeof SourceSchema>;

/** Reads catalog.json: schema errors name the field's path; a key used twice is an error. Time O(N). */
export function parseCatalog(json: unknown): Result<Catalog, string[]> {
  const parsed = CatalogSchema.safeParse(json);
  if (!parsed.success)
    return err(parsed.error.issues.map((i) => `${i.path.join(".") || "(file)"}: ${i.message}`));
  const seen = new Set<string>();
  const problems: string[] = [];
  for (const entry of parsed.data.models) {
    if (seen.has(entry.key)) problems.push(`model "${entry.key}" is listed twice`);
    seen.add(entry.key);
  }
  return problems.length > 0 ? err(problems) : ok(parsed.data);
}

/** The catalog by key. Time O(N). */
export function catalogIndex(catalog: Catalog): ReadonlyMap<string, CatalogEntry> {
  return new Map(catalog.models.map((entry) => [entry.key, entry]));
}

/** A model's width (east-west) and depth (north-south) on the ground, in metres. */
export function footprint(entry: CatalogEntry): { width: number; depth: number } {
  return {
    width: entry.bounds.max[0] - entry.bounds.min[0],
    depth: entry.bounds.max[2] - entry.bounds.min[2],
  };
}

/** The order an entry's fields are written in, whatever order the object was built in. */
const ENTRY_KEYS: readonly (keyof CatalogEntry)[] = [
  "key",
  "name",
  "file",
  "category",
  "tags",
  "bounds",
  "triangles",
  "door",
  "walkable",
  "source",
  "licence",
  "credit",
  "thumbnail",
];

/** The catalog as file text: sorted by key, one model per line, fields in a fixed order. Time O(N log N). */
export function serializeCatalog(catalog: Catalog): string {
  const rows = [...catalog.models]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((m) => {
      const ordered: Record<string, unknown> = {};
      for (const key of ENTRY_KEYS) if (m[key] !== undefined) ordered[key] = m[key];
      return `    ${JSON.stringify(ordered)}`;
    });
  return `{\n  "version": ${catalog.version},\n  "models": [\n${rows.join(",\n")}\n  ]\n}\n`;
}
