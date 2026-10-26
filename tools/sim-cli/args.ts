import { CastSelectionSchema } from "@shared/cast-selection";
import { parseArgs } from "node:util";
import { z } from "zod";
import { MYSTERIES } from "@content/mysteries";
import { err, ok, type Result } from "@shared/result";

// The harness's command line (spec 186), parsed with node:util and checked with Zod. Bad input is a short readable
// message and the usage, never a stack trace.

export const USAGE = `Usage: npm run sim -- [options]

  --cast <starter|full>   content cast (default full)
  --days <n>             in-game days to run (default 1)
  --seed <n>             world seed (default 42)
  --brain <provider>     mock or ollama (default: BRAIN_PROVIDER from .env, else mock)
  --mystery <id|none>    mystery to play: ${Object.keys(MYSTERIES).join(", ")}, or none (default stolen-relic)
  --out <dir>            where run folders go (default runs)
  --player-script <file> a scripted player: timed commands as JSON (see tools/fixtures/)
  --interactive          pause each game hour and take your commands
  --replay <runDir>      run a past run again from its calls.jsonl and check its world hash
  --quiet                print only the day summaries
  --help                 show this`;

const positiveInt = z.coerce.number().int().min(1);

const SimArgsSchema = z
  .strictObject({
    cast: CastSelectionSchema.default("full"),
    days: positiveInt.default(1),
    seed: z.coerce.number().int().default(42),
    brain: z.enum(["mock", "ollama"]).optional(),
    mystery: z
      .string()
      .refine((id) => id === "none" || id in MYSTERIES, {
        message: `unknown mystery (expected ${[...Object.keys(MYSTERIES), "none"].join(", ")})`,
      })
      .default("stolen-relic"),
    out: z.string().min(1).default("runs"),
    playerScript: z.string().min(1).optional(),
    interactive: z.boolean().default(false),
    replay: z.string().min(1).optional(),
    quiet: z.boolean().default(false),
    help: z.boolean().default(false),
  })
  .refine((args) => !(args.interactive && args.playerScript), {
    message: "use either --interactive or --player-script, not both",
  })
  .refine((args) => !(args.replay && (args.interactive || args.playerScript)), {
    message:
      "--replay uses the run's own player commands; leave out --interactive and --player-script",
  });

export type SimArgs = z.infer<typeof SimArgsSchema>;

const OPTIONS = {
  cast: { type: "string" },
  days: { type: "string" },
  seed: { type: "string" },
  brain: { type: "string" },
  mystery: { type: "string" },
  out: { type: "string" },
  "player-script": { type: "string" },
  interactive: { type: "boolean" },
  replay: { type: "string" },
  quiet: { type: "boolean" },
  help: { type: "boolean" },
} as const;

/** Parses the command line. */
export function parseSimArgs(argv: readonly string[]): Result<SimArgs, string> {
  try {
    const { values } = parseArgs({ args: [...argv], options: OPTIONS, strict: true });
    const { "player-script": playerScript, ...rest } = values;
    const parsed = SimArgsSchema.safeParse({ ...rest, playerScript });
    return parsed.success ? ok(parsed.data) : err(z.prettifyError(parsed.error));
  } catch (thrown) {
    return err(thrown instanceof Error ? thrown.message : String(thrown));
  }
}
