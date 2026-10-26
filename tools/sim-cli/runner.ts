import type { QueueStats } from "@brain/queue";
import { entriesOf } from "@shared/records";
import type { NpcId } from "@shared/ids";
import { recordFilterHit } from "@sim/filter-counts";
import { filterCounts } from "@shared/filter-counts";
import type { FilterHit, FilterObserver } from "@safety/types";
import { configuredModeration, moderateText } from "@safety/model-filter";
import type { ContentFilter } from "@safety/types";
import { loadEnv } from "@shared/env";
import { checkPlayerInput, PLAYER_INPUT_BLOCKED } from "@safety/player-input";
import type { CallLogEntry, CallLogger } from "@brain/call-log";
import type { Brain } from "@brain/types";
import type { CastSelection } from "@shared/cast-selection";
import { startingWorld, profilesForWorld } from "@bridge/starting-world";
import { ALL_NPCS } from "@content/npcs";
import { castList, createCast } from "@minds/cast";
import { replyToPlayer } from "@minds/conversation/player";
import { runConversationStep } from "@minds/conversation/turns";
import { runMindStep } from "@minds/mind-loop";
import { runBackgroundWork } from "@minds/reflection/reflect";
import { createLogger, type Logger } from "@shared/logger";
import { PLAYER } from "@sim/actors";
import { fromTotalMinutes, toTotalMinutes } from "@sim/clock";
import { activeConversationOf } from "@sim/conversation/session";
import { eventsAfter } from "@sim/event-log";
import type { WorldEvent } from "@sim/events";
import { hashWorld } from "@sim/hash";
import { endingSummary } from "@sim/mystery/ending";
import { buildNames, type NameLookup } from "@sim/perception-text";
import { applyPlayerCommand, playerSay } from "@sim/player/commands";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { formatAt, scheduleScript, type PlayerScript, type ScriptCommand } from "./player-script";
import {
  firstLeak,
  hallucinationRates,
  summarizeDay,
  totalsOf,
  RunReportSchema,
  type CallRecord,
  type DaySummary,
  type RunReport,
  type RoutineChoice,
} from "./report";
import { daySummaryLines, transcriptLines, type TranscriptLine } from "./transcript";

// The harness loop (spec 185): the phase 0 village with a mystery applied, run in 10-minute ticks until the target
// day. Each stop: time moves on (`tick`), the player's commands due now are carried out, every villager due thinks
// (`runMindStep`), conversations take a turn, and the background work (claim checks, reflections, importance) runs.
// The loop is the same for every brain; only the brain and where the player's commands come from differ.

/** Game minutes per tick. The loop also stops at any minute a player command is due. */
export const TICK_MINUTES = 10;

export const cast = createCast(ALL_NPCS);

/** What a run is: everything needed to run it again (written as `config.json`). */
export interface RunConfig {
  readonly runId: string;
  readonly replayRoutineChoices?: readonly RoutineChoice[] | undefined;
  readonly cast?: CastSelection | undefined;
  readonly seed: number;
  readonly days: number;
  /** A mystery id from `MYSTERIES`, or null to run the village without one. */
  readonly mystery: string | null;
  readonly brain: string;
  readonly playerScript: string | null;
  /** The player's commands: a script's, or (for a replay) the ones a run actually carried out. */
  readonly commands: PlayerScript;
}

/** What an interactive pause hands back: stop the run, or carry on until the first full hour `minutes` from now. */
export interface PauseAnswer {
  readonly quit: boolean;
  readonly minutes: number;
}

export interface PauseContext {
  readonly world: () => WorldState;
  readonly names: () => NameLookup;
  /** Carries out one command now, as a script would; what it did comes out through `onLines`. */
  readonly apply: (cmd: ScriptCommand) => Promise<void>;
}

export interface RunHooks {
  /** New transcript lines: events as they happen, day summaries, the ending. */
  readonly onLines?: (lines: readonly TranscriptLine[]) => void;
  /** New events, for `events.jsonl`. */
  readonly onEvents?: (events: readonly WorldEvent[]) => void;
  /** Interactive mode: called on each full game hour; the run waits for it. */
  readonly pause?: (context: PauseContext) => Promise<PauseAnswer>;
  /** Stops the run at the next stop (Ctrl-C), with a report of what ran. */
  readonly signal?: AbortSignal | undefined;
}

/** Builds the run's brain around the harness's call log; `world` is the world as it is now (the mock brain reads it). */
export type BrainBuilder = (
  log: CallLogger,
  world: () => WorldState,
) => { brain: Brain; model: string; stats?: (() => QueueStats) | undefined };

export interface RunResult {
  readonly report: RunReport;
  readonly world: WorldState;
  /** Every player command carried out, at the time it ran, as a script (`player.json`; a replay runs these). */
  readonly applied: PlayerScript;
}

/** The world a run starts from: the starter village, with the mystery applied if there is one. */
export { startingWorld };

/** Runs the village. Never throws: a crash ends the run with status `crashed` and the error in the report. */
export async function runSim(
  config: RunConfig,
  buildBrain: BrainBuilder,
  hooks: RunHooks = {},
  extraLog?: CallLogger,
): Promise<RunResult> {
  const startedAt = performance.now();
  let world = startingWorld(config.seed, config.mystery, config.cast);
  const cast = createCast(profilesForWorld(world));
  const calls: CallRecord[] = [];
  const log: CallLogger = {
    append(entry: CallLogEntry) {
      calls.push({
        day: world.time.day,
        purpose: entry.purpose,
        latencyMs: entry.latencyMs,
        ok: entry.error === null,
      });
      extraLog?.append(entry);
    },
  };
  const { brain, model, stats } = buildBrain(log, () => world);
  const names = () => buildNames(world, castList(cast));
  const emitLines = (lines: readonly TranscriptLine[]) => {
    if (lines.length > 0) hooks.onLines?.(lines);
  };
  const logger: Logger = createLogger("sim", {
    level: "warn",
    sink: (_level, args) =>
      emitLines([{ kind: "system", text: `  ! ${args.map(String).join(" ")}` }]),
  });
  const filterHits: FilterHit[] = [];
  const lastThinkStarted = new Map<NpcId, number>();
  const routineChoices: RoutineChoice[] = [];
  const replayChoices =
    config.replayRoutineChoices === undefined
      ? null
      : new Set(
          config.replayRoutineChoices.map(
            (choice) => `${toTotalMinutes(choice.time)}|${choice.npcId}|${choice.phase}`,
          ),
        );
  const options = {
    cast,
    logger,
    moderation: configuredModeration(loadEnv()),
    onFilterHit: (hit: FilterHit) => filterHits.push(hit),
    lastThinkStarted,
    farQueueDepth: () => stats?.().queued.far ?? 0,
    routineChoice: replayChoices
      ? (state: WorldState, id: NpcId, phase: "initial" | "prepared") =>
          replayChoices.has(`${toTotalMinutes(state.time)}|${id}|${phase}`)
      : undefined,
    onRoutine: (npcId: NpcId, time: WorldState["time"], phase: "initial" | "prepared") =>
      routineChoices.push({ npcId, time, phase }),
    onThinking: (marked: WorldState) => {
      for (const [id, npc] of entriesOf(marked.npcs))
        if (npc.thinking) lastThinkStarted.set(id, toTotalMinutes(marked.time));
    },
  };

  const eventsByDay = new Map<number, WorldEvent[]>();
  const lastHeading = { value: null as string | null };
  let marker = world.counters.evt ?? 0;
  /** Sends the events added since the last flush to the hooks, and files them under their day. */
  const flush = () => {
    for (const hit of filterHits.splice(0)) world = recordFilterHit(world, hit);
    const added = eventsAfter(world, marker);
    if (added.length === 0) return;
    marker = world.counters.evt ?? marker;
    for (const event of added) {
      const bucket = eventsByDay.get(event.time.day) ?? [];
      bucket.push(event);
      eventsByDay.set(event.time.day, bucket);
    }
    hooks.onEvents?.(added);
    emitLines(transcriptLines(added, names(), lastHeading));
  };

  const summaries: DaySummary[] = [];
  const summarize = (day: number) => {
    const summary = summarizeDay(
      world,
      day,
      calls.filter((c) => c.day === day),
      eventsByDay.get(day) ?? [],
    );
    summaries.push(summary);
    emitLines(daySummaryLines(summary));
    lastHeading.value = null;
  };

  const applied: PlayerScript = [];
  const apply = async (cmd: ScriptCommand) => {
    applied.push({ at: formatAt(world.time), cmd });
    world = await applyCommand(world, cmd, brain, options);
    flush();
  };

  const end = toTotalMinutes({ day: config.days + 1, minute: 0 });
  const schedule = scheduleScript(config.commands, world.time, fromTotalMinutes(end));
  let nextCommand = 0;
  let nextPause = hooks.pause ? nextHour(toTotalMinutes(world.time)) : Infinity;
  let status: RunReport["status"] = "finished";
  let error: string | null = null;

  try {
    flush();
    while (world.outcome === null && toTotalMinutes(world.time) < end && !hooks.signal?.aborted) {
      const now = toTotalMinutes(world.time);
      const due = schedule[nextCommand];
      const stop = Math.min(
        (Math.floor(now / TICK_MINUTES) + 1) * TICK_MINUTES,
        due ? toTotalMinutes(due.time) : Infinity,
        nextPause,
        end,
      );
      const dayBefore = world.time.day;
      world = tick(world, stop - now);
      flush();
      if (world.time.day !== dayBefore) summarize(dayBefore);
      if (stop >= end) break;

      for (
        let cmd = schedule[nextCommand];
        cmd && toTotalMinutes(cmd.time) === stop;
        cmd = schedule[nextCommand]
      ) {
        nextCommand += 1;
        await apply(cmd.cmd);
      }
      if (hooks.pause && stop === nextPause && stop < end) {
        const answer = await hooks.pause({ world: () => world, names, apply });
        if (answer.quit) break;
        nextPause = nextHour(stop + Math.max(0, answer.minutes - 1));
      }
      if (world.outcome !== null) break;

      world = await runMindStep(world, brain, options);
      flush();
      world = await runConversationStep(world, brain, options);
      flush();
      world = await runBackgroundWork(world, brain, options);
      flush();
    }
  } catch (thrown) {
    status = "crashed";
    error = thrown instanceof Error ? (thrown.stack ?? thrown.message) : String(thrown);
    emitLines([{ kind: "rejection", text: `The run crashed: ${error}` }]);
  }

  // The day the run stopped in, unless it stopped exactly at a midnight already summarized.
  const lastDay = world.time.day;
  if (!summaries.some((s) => s.day === lastDay) && toTotalMinutes(world.time) < end)
    summarize(lastDay);
  if (world.outcome !== null) {
    emitLines(
      endingSummary(world, names())
        .split("\n")
        .map((text) => ({ kind: "system" as const, text })),
    );
  }

  const totals = totalsOf(summaries, calls);
  const leak = firstLeak(world);
  const rates = hallucinationRates(totals);
  const report = RunReportSchema.parse({
    runId: config.runId,
    seed: config.seed,
    days: config.days,
    daysRun: summaries.length,
    brain: config.brain,
    model,
    mystery: config.mystery,
    playerScript: config.playerScript,
    status,
    error,
    outcome: world.outcome,
    finalTime: formatAt(world.time),
    routineChoices,
    filterHits: filterCounts(world.counters),
    finalHash: hashWorld(world),
    wallMs: Math.round(performance.now() - startedAt),
    daySummaries: summaries,
    totals,
    secretFirstLeakedDay: leak?.day ?? null,
    secretLeakedBy: leak?.source ?? null,
    solvedByScriptDay:
      config.playerScript !== null && world.outcome === "solved" ? world.time.day : null,
    hallucinationRate: rates.rate,
    hallucinationsCaughtRate: rates.caught,
  });
  return { report, world, applied };
}

/** The first full hour after `total` minutes. */
function nextHour(total: number): number {
  return (Math.floor(total / 60) + 1) * 60;
}

/**
 * Carries out one player command. `visit` walks to where the villager is now (nothing if already there). A `say` while
 * the player is in a conversation is a line in it, and the villager answers at player priority; any other `say` is
 * said aloud to whoever is there. Everything else goes through `applyPlayerCommand`, so the world's rules apply.
 */
export async function applyCommand(
  world: WorldState,
  cmd: ScriptCommand,
  brain: Brain,
  options: {
    cast: typeof cast;
    logger: Logger;
    moderation?: ContentFilter | undefined;
    onFilterHit?: FilterObserver | undefined;
  },
): Promise<WorldState> {
  if (cmd.type === "say") {
    const verdict = checkPlayerInput(cmd.text);
    if (!verdict.allowed) {
      options.logger.info(PLAYER_INPUT_BLOCKED);
      return recordFilterHit(world, {
        direction: "input",
        category: verdict.category ?? "content",
      });
    }
  }
  if (cmd.type === "say" && options.moderation) {
    const verdict = await moderateText(options.moderation, cmd.text, {
      direction: "input",
      kind: "player",
    });
    if (!verdict.allowed) {
      options.logger.info(PLAYER_INPUT_BLOCKED);
      return recordFilterHit(world, {
        direction: "input",
        category: verdict.category ?? "content",
      });
    }
  }
  if (cmd.type === "visit") {
    const place = world.npcs[cmd.npc]?.location;
    if (!place || place === world.player.location) return world;
    return applyPlayerCommand(world, { type: "move_to", to: place }).world;
  }
  if (cmd.type === "say") {
    const conversation = activeConversationOf(world, PLAYER);
    if (conversation) {
      const said = playerSay(world, conversation.id, cmd.text);
      if (said.ok)
        return (await replyToPlayer(said.value.world, conversation.id, brain, options)).world;
    }
  }
  return applyPlayerCommand(world, cmd).world;
}
