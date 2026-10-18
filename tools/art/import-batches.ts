// Import prepared, supplied batch exports through the normal optimisation, measurement and catalog pipeline.
import { readFileSync, mkdirSync, statSync } from "node:fs";
import { dirname } from "node:path";
import { z } from "zod";
import { MODEL_CATEGORIES } from "@game/map/catalog";
import { readCatalog, writeCatalog } from "./catalog-file";
import { scriptEntry, upsertEntries } from "./catalog-tools";
import { measureModel } from "./measure-model";
import { optimiseGlb } from "./optimise";

const Model = z
  .object({
    batch: z.enum(["b", "c", "d"]),
    parent: z.string(),
    piece: z.string().nullable(),
    key: z.string(),
    category: z.enum(MODEL_CATEGORIES),
    folder: z.string(),
    source: z.string(),
    tags: z.array(z.string()),
    walkable: z.boolean(),
  })
  .strict();
const models = z
  .array(Model)
  .parse(JSON.parse(readFileSync("tools/art/batch-models.json", "utf8")));
let catalog = readCatalog();
for (const model of models) {
  const file = `${model.category}/${model.key}.glb`,
    out = `assets/models/${file}`;
  mkdirSync(dirname(out), { recursive: true });
  optimiseGlb(`assets/models/.build/batch-imports/prepared/${model.key}.glb`, out);
  const measure = await measureModel(out);
  const previous = catalog.models.find((e) => e.key === model.key);
  const entry = scriptEntry(
    {
      key: model.key,
      category: model.category,
      folder: model.folder,
      script: `tools/art/${model.folder}/build_${model.key}.py`,
    },
    measure,
    previous,
  );
  catalog = upsertEntries(catalog, [
    {
      ...entry,
      tags: [...new Set([...(previous?.tags ?? []), ...model.tags])],
      walkable: model.walkable,
    },
  ]);
  writeCatalog(catalog);
  console.log(
    `${model.key}: ${measure.triangles} triangles, ${(statSync(out).size / 1024).toFixed(0)} KB`,
  );
}
console.log(`Imported ${models.length} models; catalog has ${catalog.models.length} entries.`);
