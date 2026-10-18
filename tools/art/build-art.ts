// `npm run art:build [-- name ...]`: builds our own models from the art scripts (spec 220c). Each script in
// tools/art/<folder>/build_<name>.py runs in a fresh headless Blender (on the PATH, or BLENDER=<path>) into
// assets/models/.build/<name>/ (the .blend and the raw export, not in git); the export is optimised with glTF Transform
// into assets/models/<category>/<name>.glb, measured, and written into assets/models/catalog.json.
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { readCatalog, writeCatalog } from "./catalog-file";
import { artScripts, scriptEntry, upsertEntries } from "./catalog-tools";
import { measureModel } from "./measure-model";
import { optimiseGlb, run } from "./optimise";

const BUILD_DIR = "assets/models/.build";

function scriptPaths(): string[] {
  const paths: string[] = [];
  for (const folder of readdirSync("tools/art")) {
    const dir = join("tools/art", folder);
    if (!statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir)) paths.push(`${dir}/${file}`);
  }
  return paths;
}

async function main(): Promise<void> {
  const wanted = new Set(process.argv.slice(2).filter((a) => !a.startsWith("-")));
  const scripts = artScripts(scriptPaths()).filter((s) => wanted.size === 0 || wanted.has(s.key));
  const unknown = [...wanted].filter((w) => !scripts.some((s) => s.key === w));
  if (unknown.length > 0) throw new Error(`No art script for: ${unknown.join(", ")}`);

  let catalog = readCatalog();
  const previous = new Map(catalog.models.map((m) => [m.key, m]));
  for (const art of scripts) {
    const started = Date.now();
    const work = join(BUILD_DIR, art.key);
    mkdirSync(work, { recursive: true });
    run(
      process.env["BLENDER"] ?? "blender",
      [
        "--background",
        "--factory-startup",
        "--python-exit-code",
        "1",
        "--python",
        art.script,
        "--",
        work,
        "--no-render",
        "--skip",
        "grass",
      ],
      true,
    );
    const out = join("assets/models", art.category, `${art.key}.glb`);
    mkdirSync(dirname(out), { recursive: true });
    optimiseGlb(join(work, `${art.key}.glb`), out);
    const measure = await measureModel(out);
    const entry = scriptEntry(art, measure, previous.get(art.key));
    catalog = upsertEntries(catalog, [entry]);
    // Written after every model, so a failure later keeps what was built.
    writeCatalog(catalog);
    const kb = (statSync(out).size / 1024).toFixed(0);
    const [w, h, d] = measure.bounds.max.map((v, i) => (v - measure.bounds.min[i]!).toFixed(1));
    const seconds = ((Date.now() - started) / 1000).toFixed(0);
    console.log(
      `${art.key}: ${measure.triangles} triangles, ${w} × ${d} m and ${h} m tall, ${kb} KB  [${seconds} s]`,
    );
  }
}

await main();
