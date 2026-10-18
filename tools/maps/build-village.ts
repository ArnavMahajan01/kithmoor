// `npm run map:build`: builds assets/maps/village.glb (spec 218). Runs the Blender script (tools/maps/build_village.py,
// which also saves assets/maps/village.blend), optimises the export with glTF Transform the way the `gltf-scenes`
// skill says (prune first keeping empty nodes, then optimise without flattening, joining, simplifying or pruning, so
// the named nodes survive), then checks the result (check-village.ts). Needs Blender on the PATH (or BLENDER=<path>).
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkVillageFile, VILLAGE_GLB } from "./check-village";

const GLTF_TRANSFORM = "@gltf-transform/cli@4.5.1";

function run(command: string, args: readonly string[]): void {
  const result = spawnSync(command, args, { stdio: ["ignore", "inherit", "inherit"] });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} ${args.join(" ")} exited with ${result.status}`);
}

const work = mkdtempSync(join(tmpdir(), "village-"));
try {
  const raw = join(work, "village.raw.glb");
  const pruned = join(work, "village.pruned.glb");
  run(process.env["BLENDER"] ?? "blender", [
    "--background",
    "--python-exit-code",
    "1",
    "--python",
    "tools/maps/build_village.py",
    "--",
    raw,
  ]);
  run("npx", ["--yes", GLTF_TRANSFORM, "prune", raw, pruned, "--keep-leaves", "true"]);
  run("npx", [
    "--yes",
    GLTF_TRANSFORM,
    "optimize",
    pruned,
    VILLAGE_GLB,
    "--flatten",
    "false",
    "--join",
    "false",
    "--simplify",
    "false",
    "--prune",
    "false",
    "--compress",
    "meshopt",
    "--texture-compress",
    "webp",
  ]);
  const kb = (path: string) => `${(statSync(path).size / 1024).toFixed(0)} KB`;
  console.log(`raw export ${kb(raw)} → ${VILLAGE_GLB} ${kb(VILLAGE_GLB)}`);
  process.exitCode = checkVillageFile(VILLAGE_GLB).length > 0 ? 1 : 0;
} finally {
  rmSync(work, { recursive: true, force: true });
}
