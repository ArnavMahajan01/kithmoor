import type { CastSelection } from "@shared/cast-selection";
import { join } from "node:path";
import { readCallLogFile, createFileCallLog } from "@brain/call-log-file";
import type { CallLogEntry } from "@brain/call-log";
import type { Env } from "@shared/env";
import type { SimArgs } from "./args";
import { brainBuilder, type HarnessBrain } from "./brains";
import { interactivePause, type ReadLine } from "./interactive";
import type { PlayerScript } from "./player-script";
import { readPlayerScript } from "./player-script-file";
import { createRunDir, newRunId, readConfig, readPlayer, readReport } from "./run-dir";
import type { RoutineChoice, RunReport } from "./report";
import { runSim, TICK_MINUTES, type RunHooks } from "./runner";
import { paint, type TranscriptLine } from "./transcript";

// One harness run from parsed arguments: a fresh run (scripted, interactive, or with nobody playing), or a replay of a
// past run checked against its world hash (spec 193). Kept apart from main.ts so tests can run it.

export interface CliIo {
  readonly print: (text: string) => void;
  readonly env: Pick<Env, "BRAIN_PROVIDER" | "OLLAMA_URL" | "OLLAMA_MODEL">;
  readonly color: boolean;
  readonly signal?: AbortSignal | undefined;
  /** Where typed lines come from, for `--interactive`. */
  readonly readLine?: ReadLine | undefined;
}

export interface CliResult {
  readonly code: number;
  readonly runDir: string | null;
  readonly report: RunReport | null;
}

interface Plan {
  readonly cast: CastSelection;
  readonly seed: number;
  readonly days: number;
  readonly mystery: string | null;
  readonly brain: HarnessBrain;
  readonly playerScript: string | null;
  readonly commands: PlayerScript;
  readonly replayOf: string | null;
  readonly replayEntries?: readonly CallLogEntry[];
  readonly replayRoutineChoices?: readonly RoutineChoice[];
  readonly expectHash?: string;
}

function fail(io: CliIo, message: string): CliResult {
  io.print(message);
  return { code: 1, runDir: null, report: null };
}

/** Works out what to run from the arguments (and, for a replay, the past run's folder). */
function planFrom(args: SimArgs, io: CliIo): Plan | string {
  if (args.replay) {
    const config = readConfig(args.replay);
    if (!config.ok) return config.error;
    const original = readReport(args.replay);
    if (!original.ok) return original.error;
    const player = readPlayer(args.replay);
    const entries = readCallLogFile(join(args.replay, "calls.jsonl"));
    if (!entries.ok) return entries.error;
    return {
      cast: config.value.cast ?? "starter",
      seed: config.value.seed,
      days: config.value.days,
      mystery: config.value.mystery,
      brain: "replay",
      playerScript: config.value.playerScript,
      commands: player.ok ? player.value : config.value.commands,
      replayOf: args.replay,
      replayEntries: entries.value,
      expectHash: original.value.finalHash,
      replayRoutineChoices: original.value.routineChoices ?? [],
    };
  }
  const provider = args.brain ?? io.env.BRAIN_PROVIDER;
  if (provider !== "mock" && provider !== "ollama") {
    return provider === "replay"
      ? "To replay a run, use --replay <runDir>."
      : `BRAIN_PROVIDER=${provider} isn't available in the harness yet (use mock or ollama).`;
  }
  let commands: PlayerScript = [];
  if (args.playerScript) {
    const script = readPlayerScript(args.playerScript);
    if (!script.ok) return script.error;
    commands = script.value;
  }
  return {
    cast: args.cast,
    seed: args.seed,
    days: args.days,
    mystery: args.mystery === "none" ? null : args.mystery,
    brain: provider,
    playerScript: args.playerScript ?? null,
    commands,
    replayOf: null,
  };
}

/** Runs the harness once. Returns the exit code, the run folder, and the report. */
export async function simulate(args: SimArgs, io: CliIo): Promise<CliResult> {
  const plan = planFrom(args, io);
  if (typeof plan === "string") return fail(io, plan);
  if (args.interactive && !io.readLine) return fail(io, "--interactive needs a terminal");

  const runId = newRunId(plan.seed);
  const dir = createRunDir(args.out, runId);
  dir.writeConfig({
    runId,
    createdAt: new Date().toISOString(),
    cast: plan.cast,
    seed: plan.seed,
    days: plan.days,
    mystery: plan.mystery,
    brain: plan.brain,
    playerScript: plan.playerScript,
    interactive: args.interactive,
    replayOf: plan.replayOf,
    tickMinutes: TICK_MINUTES,
    commands: plan.commands,
  });

  const show = (line: TranscriptLine) => !args.quiet || line.kind === "summary";
  const print = (lines: readonly TranscriptLine[]) => {
    for (const line of lines) if (show(line)) io.print(paint(line, io.color));
  };
  const hooks: RunHooks = {
    onLines: (lines) => {
      dir.appendTranscript(lines.map((l) => l.text));
      print(lines);
    },
    onEvents: (events) => dir.appendEvents(events),
    signal: io.signal,
    ...(args.interactive && io.readLine
      ? {
          pause: interactivePause(io.readLine, (lines) =>
            print(lines.map((text) => ({ kind: "plain", text }))),
          ),
        }
      : {}),
  };

  io.print(
    `Run ${runId}: seed ${plan.seed}, ${plan.days} day(s), brain ${plan.brain}, mystery ${plan.mystery ?? "none"}${plan.playerScript ? `, player ${plan.playerScript}` : ""}${plan.replayOf ? `, replaying ${plan.replayOf}` : ""}`,
  );
  const result = await runSim(
    {
      runId,
      cast: plan.cast,
      seed: plan.seed,
      days: plan.days,
      mystery: plan.mystery,
      brain: plan.brain,
      playerScript: plan.playerScript,
      commands: plan.commands,
      replayRoutineChoices: plan.replayRoutineChoices,
    },
    brainBuilder({
      provider: plan.brain,
      runId,
      seed: plan.seed,
      env: io.env,
      replayEntries: plan.replayEntries,
    }),
    hooks,
    createFileCallLog(runId, args.out),
  );
  dir.writePlayer(result.applied);
  dir.writeReport(result.report);

  const { report } = result;
  io.print(
    `${report.status === "crashed" ? "Crashed" : "Done"} at ${report.finalTime}: outcome ${report.outcome ?? "open"}, ${report.totals.calls} model calls, world hash ${report.finalHash}`,
  );
  io.print(`Written to ${dir.path}`);
  let code = report.status === "crashed" ? 1 : 0;
  if (plan.expectHash !== undefined) {
    if (plan.expectHash === report.finalHash) {
      io.print(`Replay matches: ${report.finalHash}`);
    } else {
      io.print(
        `Replay MISMATCH: the original ended with ${plan.expectHash}, this replay with ${report.finalHash}`,
      );
      code = 1;
    }
  }
  return { code, runDir: dir.path, report };
}
