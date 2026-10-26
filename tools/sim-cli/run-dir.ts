import { CastSelectionSchema } from "@shared/cast-selection";
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
import { PlayerScriptSchema } from "./player-script";
import { RunReportSchema, type RunReport } from "./report";
import type { RunConfig } from "./runner";

// Each run writes its own folder (spec 187): `runs/<date>-<seed>-<shortid>/` with
//   config.json     what the run was (seed, days, brain, mystery, the player's commands)
//   calls.jsonl     every model call (brain/call-log-file.ts), which is what `--replay` feeds back
//   events.jsonl    every world event, one per line
//   transcript.txt  the transcript as printed, without colour
//   player.json     the player commands carried out, at the times they ran (what a replay runs)
//   report.json     the run's numbers (report.ts)
// `runs/` is gitignored.

export const RunConfigSchema = z.strictObject({
  cast: CastSelectionSchema.optional(),
  runId: z.string().min(1),
  createdAt: z.string(),
  seed: z.number().int(),
  days: z.number().int().min(1),
  mystery: z.string().nullable(),
  brain: z.string(),
  playerScript: z.string().nullable(),
  interactive: z.boolean(),
  /** The run folder this one replays, if it is a replay. */
  replayOf: z.string().nullable(),
  tickMinutes: z.number().int().min(1),
  commands: PlayerScriptSchema,
});
export type StoredConfig = z.infer<typeof RunConfigSchema>;

/** `2026-10-16-42-a1b2c3`: the date, the seed, and six random hex characters so two runs never share a folder. */
export function newRunId(seed: number, now: Date = new Date()): string {
  const date = now.toISOString().slice(0, 10);
  const seedPart = seed < 0 ? `m${-seed}` : String(seed);
  return `${date}-${seedPart}-${randomBytes(3).toString("hex")}`;
}

export interface RunDir {
  readonly id: string;
  readonly path: string;
  writeConfig(config: StoredConfig): void;
  appendEvents(events: readonly unknown[]): void;
  appendTranscript(lines: readonly string[]): void;
  writePlayer(commands: RunConfig["commands"]): void;
  writeReport(report: RunReport): void;
}

/** Creates `<out>/<runId>/` and returns writers for its files. Writes are synchronous, so nothing is lost on Ctrl-C. */
export function createRunDir(out: string, runId: string): RunDir {
  const path = join(out, runId);
  mkdirSync(path, { recursive: true });
  const file = (name: string) => join(path, name);
  const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
  writeFileSync(file("events.jsonl"), "");
  writeFileSync(file("transcript.txt"), "");
  return {
    id: runId,
    path,
    writeConfig: (config) =>
      writeFileSync(file("config.json"), json(RunConfigSchema.parse(config))),
    appendEvents: (events) => {
      if (events.length === 0) return;
      appendFileSync(file("events.jsonl"), events.map((e) => `${JSON.stringify(e)}\n`).join(""));
    },
    appendTranscript: (lines) => {
      if (lines.length === 0) return;
      appendFileSync(file("transcript.txt"), `${lines.join("\n")}\n`);
    },
    writePlayer: (commands) => writeFileSync(file("player.json"), json(commands)),
    writeReport: (report) =>
      writeFileSync(file("report.json"), json(RunReportSchema.parse(report))),
  };
}

function readJson<T>(path: string, schema: z.ZodType<T>): Result<T, string> {
  if (!existsSync(path)) return err(`${path} does not exist`);
  try {
    const parsed = schema.safeParse(JSON.parse(readFileSync(path, "utf8")));
    return parsed.success ? ok(parsed.data) : err(`${path}: ${z.prettifyError(parsed.error)}`);
  } catch (thrown) {
    return err(`${path}: ${thrown instanceof Error ? thrown.message : String(thrown)}`);
  }
}

export const readConfig = (dir: string) => readJson(join(dir, "config.json"), RunConfigSchema);
export const readReport = (dir: string) => readJson(join(dir, "report.json"), RunReportSchema);
export const readPlayer = (dir: string) => readJson(join(dir, "player.json"), PlayerScriptSchema);
