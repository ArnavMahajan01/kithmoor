import { CastSelectionSchema } from "@shared/cast-selection";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { MYSTERIES } from "@content/mysteries";
import { err, ok, type Result } from "@shared/result";
import { simulate, type CliIo } from "./cli";
import {
  BatchFileSchema,
  batchTable,
  gateLines,
  rowOf,
  type BatchFile,
  type BatchRow,
} from "./table";

export {
  BatchFileSchema,
  BatchRowSchema,
  GATE,
  batchTable,
  gateLines,
  meanOf,
  median,
  rowOf,
  type BatchFile,
  type BatchRow,
} from "./table";

// Batch runs (spec 195): the same run over several seeds, one after another, then one table of what matters across
// them. Each run gets its own folder inside the batch folder, and the table is written as batch.json and summary.txt.

export const BATCH_USAGE = `Usage: npm run sim:batch -- --seeds <from..to | a,b,c> [options]

  --seeds <list>         seeds to run, e.g. 1..10 or 3,7,9 (required)
  --cast <starter|full>   content cast (default full)
  --days <n>             in-game days per run (default 30)
  --brain <provider>     mock or ollama (default: BRAIN_PROVIDER from .env, else mock)
  --mystery <id|none>    default stolen-relic
  --player-script <file> the scripted player for every run (default tools/fixtures/player-ask-everyone.json; none for no player)
  --out <dir>            where the batch folder goes (default runs)`;

export const DEFAULT_BATCH_SCRIPT = "tools/fixtures/player-ask-everyone.json";

/** "1..10" → 1…10; "3,7,9" → 3, 7, 9. */
export function parseSeeds(text: string): Result<number[], string> {
  const range = /^(-?\d+)\.\.(-?\d+)$/.exec(text);
  if (range) {
    const from = Number(range[1]);
    const to = Number(range[2]);
    if (to < from) return err(`--seeds ${text}: the range runs backwards`);
    if (to - from >= 1000) return err(`--seeds ${text}: at most 1000 seeds`);
    return ok(Array.from({ length: to - from + 1 }, (_, i) => from + i));
  }
  const list = text.split(",").map((part) => part.trim());
  if (list.every((part) => /^-?\d+$/.test(part))) return ok(list.map(Number));
  return err(`--seeds ${text}: use a range like 1..10 or a list like 3,7,9`);
}

const BatchArgsSchema = z.strictObject({
  cast: CastSelectionSchema.default("full"),
  seeds: z.string(),
  days: z.coerce.number().int().min(1).default(30),
  brain: z.enum(["mock", "ollama"]).optional(),
  mystery: z
    .string()
    .refine((id) => id === "none" || id in MYSTERIES, { message: "unknown mystery" })
    .default("stolen-relic"),
  playerScript: z.string().min(1).default(DEFAULT_BATCH_SCRIPT),
  out: z.string().min(1).default("runs"),
  help: z.boolean().default(false),
});
export type BatchArgs = z.infer<typeof BatchArgsSchema> & { readonly seedList: readonly number[] };

export function parseBatchArgs(argv: readonly string[]): Result<BatchArgs, string> {
  try {
    const { values } = parseArgs({
      args: [...argv],
      options: {
        seeds: { type: "string" },
        cast: { type: "string" },
        days: { type: "string" },
        brain: { type: "string" },
        mystery: { type: "string" },
        "player-script": { type: "string" },
        out: { type: "string" },
        help: { type: "boolean" },
      },
      strict: true,
    });
    if (values.help)
      return ok({ ...BatchArgsSchema.parse({ seeds: "1" }), help: true, seedList: [] });
    const { "player-script": playerScript, ...rest } = values;
    const parsed = BatchArgsSchema.safeParse({ ...rest, playerScript });
    if (!parsed.success) return err(z.prettifyError(parsed.error));
    const seeds = parseSeeds(parsed.data.seeds);
    return seeds.ok ? ok({ ...parsed.data, seedList: seeds.value }) : seeds;
  } catch (thrown) {
    return err(thrown instanceof Error ? thrown.message : String(thrown));
  }
}

/** Runs every seed in turn (quietly), then prints and writes the table. Returns the exit code. */
export async function runBatch(args: BatchArgs, io: CliIo): Promise<{ code: number; dir: string }> {
  const batchId = `batch-${new Date().toISOString().slice(0, 10)}-${randomBytes(3).toString("hex")}`;
  const dir = join(args.out, batchId);
  mkdirSync(dir, { recursive: true });
  const script = args.playerScript === "none" ? undefined : args.playerScript;
  const rows: BatchRow[] = [];
  io.print(
    `Batch ${batchId}: seeds ${args.seeds}, ${args.days} day(s) each${script ? `, player ${script}` : ""}`,
  );
  for (const seed of args.seedList) {
    const result = await simulate(
      {
        cast: args.cast,
        days: args.days,
        seed,
        brain: args.brain,
        mystery: args.mystery,
        out: dir,
        playerScript: script,
        interactive: false,
        replay: undefined,
        quiet: true,
        help: false,
      },
      {
        ...io,
        print: (text) =>
          text.startsWith("Done") || text.startsWith("Run ") ? io.print(text) : undefined,
      },
    );
    if (result.report) rows.push(rowOf(result.report));
    if (io.signal?.aborted) break;
  }
  const table = [...batchTable(rows), "", ...gateLines(rows, args.days)];
  for (const line of table) io.print(line);
  const file: BatchFile = {
    batchId,
    cast: args.cast,
    days: args.days,
    brain: args.brain ?? io.env.BRAIN_PROVIDER,
    playerScript: script ?? null,
    rows,
  };
  writeFileSync(
    join(dir, "batch.json"),
    `${JSON.stringify(BatchFileSchema.parse(file), null, 2)}\n`,
  );
  writeFileSync(join(dir, "summary.txt"), `${table.join("\n")}\n`);
  io.print(`Written to ${dir}`);
  return { code: rows.some((r) => r.status === "crashed") ? 1 : 0, dir };
}

/** Reads a batch folder's batch.json. */
export function readBatch(dir: string): Result<BatchFile, string> {
  try {
    const parsed = BatchFileSchema.safeParse(
      JSON.parse(readFileSync(join(dir, "batch.json"), "utf8")),
    );
    return parsed.success ? ok(parsed.data) : err(z.prettifyError(parsed.error));
  } catch (thrown) {
    return err(thrown instanceof Error ? thrown.message : String(thrown));
  }
}
