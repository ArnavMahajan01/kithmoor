// Runs a command and optimises a .glb the way the `gltf-scenes` skill says (spec 218): prune first keeping empty
// nodes, then optimise without flattening, joining, simplifying or pruning, so named nodes survive; meshopt geometry
// and WebP textures.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const GLTF_TRANSFORM = "@gltf-transform/cli@4.5.1";

/** Runs a command with an argument list (never a shell string); throws with its output if it fails. */
export function run(command: string, args: readonly string[], quiet = false): string {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (!quiet && result.stdout) process.stdout.write(result.stdout);
  if (result.status !== 0)
    throw new Error(
      `${command} ${args.join(" ")} exited with ${result.status}\n${result.stdout}\n${result.stderr}`,
    );
  return result.stdout;
}

/** Writes an optimised copy of `raw` to `out`. */
export function optimiseGlb(raw: string, out: string): void {
  const work = mkdtempSync(join(tmpdir(), "kithmoor-glb-"));
  try {
    const pruned = join(work, "pruned.glb");
    run("npx", ["--yes", GLTF_TRANSFORM, "prune", raw, pruned, "--keep-leaves", "true"], true);
    run(
      "npx",
      [
        "--yes",
        GLTF_TRANSFORM,
        "optimize",
        pruned,
        out,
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
      ],
      true,
    );
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
