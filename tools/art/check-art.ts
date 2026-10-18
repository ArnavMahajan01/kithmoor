// `npm run art:check`: checks assets/models/catalog.json (spec 220c): every model's file exists and matches its
// measured triangles and size, stays within its category's budget, has a row in assets/CREDITS.md, and its source
// (script, pack or imported original) is there.
import { existsSync, readFileSync } from "node:fs";
import { checkCatalog, creditNames } from "./catalog-tools";
import { readCatalog } from "./catalog-file";
import { measureModel, type ModelMeasure } from "./measure-model";

const catalog = readCatalog();
const measured = new Map<string, ModelMeasure | string>();
for (const entry of catalog.models) {
  const file = `assets/models/${entry.file}`;
  if (!existsSync(file)) continue;
  try {
    measured.set(entry.key, await measureModel(file));
  } catch (error) {
    measured.set(entry.key, error instanceof Error ? error.message : String(error));
  }
}
const problems = checkCatalog(catalog, {
  exists: existsSync,
  measure: (entry) => measured.get(entry.key) ?? "not measured",
  credits: creditNames(readFileSync("assets/CREDITS.md", "utf8")),
});
for (const problem of problems) console.log(problem);
console.log(
  problems.length === 0
    ? `catalog OK: ${catalog.models.length} models`
    : `${problems.length} problem(s) in ${catalog.models.length} models`,
);
process.exitCode = problems.length === 0 ? 0 : 1;
