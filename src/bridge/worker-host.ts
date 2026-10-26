import { runSleepTransition } from "./sleep-runner";
import { recordFilterHit } from "@sim/filter-counts";
import type { FilterObserver } from "@safety/types";
import { configuredModeration, moderateText } from "@safety/model-filter";
import { INPUT_CHECK_UNAVAILABLE } from "@safety/player-input";
import type { ContentFilter } from "@safety/types";
import { checkBlocklist } from "@safety/blocklist";
import { checkPlayerInput, PLAYER_INPUT_BLOCKED } from "@safety/player-input";
import { PERFORMANCE_PROFILES, type PerformancePreset } from "./performance-preset";
import type { BrainConfiguration } from "./brain-configuration";
import { crossedSaveDawn } from "./autosave";
import { buildLoadedSnapshot, restoreSavedWorld } from "./restore-save";
import type { CachedEmbedder, EmbeddingCacheData } from "@brain/embeddings/cache";
import { deserializeSave, serializeSave } from "@persistence/serialize";
import { getJournal } from "./journal-view";
import type { DecisionDebug } from "@minds/decide/decide";
import type { MemoryRecord } from "@sim/memory/types";
import { createDialogueState } from "./dialogue-state";
import { generateQuickReplies } from "@minds/prompts/quick-replies";
import { createBrain } from "@brain/factory";
import { warmUpBrain } from "@brain/warmup";
import { createAdaptiveTime } from "./adaptive-time";
import { createCallBudget } from "@brain/call-budget";
import type { QueueOptions, QueueStats } from "@brain/queue";
import type { Brain } from "@brain/types";
import { ALL_NPCS } from "@content/npcs";
import type { CastSelection } from "@shared/cast-selection";
import { castList, createCast } from "@minds/cast";
import { replyToPlayerOn } from "@minds/conversation/player";
import { runConversationStepOn } from "@minds/conversation/turns";
import { runMindStepOn } from "@minds/mind-loop";
import { runBackgroundWorkOn, type ReflectionOutcome } from "@minds/reflection/reflect";
import { worldRef, type WorldRef } from "@minds/world-ref";
import { assertNever } from "@shared/assert-never";
import { isDevBuild, loadEnv } from "@shared/env";
import type { ConversationId, NpcId, ObjectId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { compareStrings, entriesOf, sortedKeys } from "@shared/records";
import { PLAYER } from "@sim/actors";
import { toTotalMinutes } from "@sim/clock";
import { activeConversationOf } from "@sim/conversation/session";
import { eventNumber, eventsAfter } from "@sim/event-log";
import { applyPlayerCommand, playerSay, type PlayerCommand } from "@sim/player/commands";
import { tick as simTick } from "@sim/scheduler";
import { finishThinking } from "@sim/thinking";
import type { WorldState } from "@sim/world";
import {
  assessModelStatus,
  shouldProbe,
  STATUS_EVERY_STEPS,
  type ProbeResult,
} from "./model-status";
import { inspectNpc } from "./npc-mind";
import {
  DEFAULT_SPEED,
  describeIssues,
  FromWorkerSchema,
  ToWorkerSchema,
  type FromWorker,
  type ToWorker,
} from "./protocol";
import { buildRenderSnapshot } from "./render-snapshot";
import { startingWorld, profilesForWorld } from "./starting-world";

// Everything the sim worker does (specs 200–206), as a plain object so tests can drive it step by step without a real
// Worker; sim-worker.ts only wires it to `self` and a 100 ms timer.
//
// The loop. Every `step` is 100 ms of real time. The player's queued commands are carried out, then the clock moves
// on by the whole game minutes that have built up at the current speed (1 game minute per real second by default).
// Model work runs beside the clock, never in its way: once per game minute, if no round is running, a round starts
// (minds think, conversations take a turn, and every 10 game minutes the background work), each step on the live world
// through a `WorldRef`, so answers land on the world as it is when they arrive and ticking never waits for them.
//
// Out: new events after every change, oldest first; the thinking villagers whenever that set changes; a snapshot
// four times a second while running. In: every message is parsed with `ToWorkerSchema` first.

/** Real milliseconds per step of the loop. */
export const STEP_MS = 100;
/** Real milliseconds between snapshots: 4 Hz. */
export const SNAPSHOT_MS = 250;
/** How often the background work (claim checks, reflections, importance) runs, in game minutes, as in the harness. */
export const BACKGROUND_EVERY_MINUTES = 10;
/** Failed steps, with no tick getting through between them, before the loop pauses itself. */
export const MAX_FAILED_STEPS = 3;

export interface WorkerHostOptions {
  readonly maxCallsPerGameHour?: number | undefined;
  readonly moderation?: ContentFilter | undefined;
  readonly embeddingCache?: CachedEmbedder;
  /** Sends a message to the main thread. */
  readonly post: (message: FromWorker) => void;
  /**
   * Builds the brain. Defaults to `createBrain` from the env (`mock` unless the build sets `VITE_BRAIN_PROVIDER`).
   * `provider` and `stats` (the queue's numbers) let the worker report the model's status (spec 279); a brain that
   * has neither is reported as offline.
   */
  readonly createBrain?:
    | ((
        runId: string,
        configuration?: BrainConfiguration,
        queueOptions?: Pick<QueueOptions, "admission">,
      ) => {
        brain: Brain;
        model: string;
        provider?: string | undefined;
        stats?: (() => QueueStats) | undefined;
      })
    | undefined;
  /** A millisecond clock for the health probe. Tests replace it. Defaults to `performance.now`. */
  readonly now?: (() => number) | undefined;
  /** The world `init` starts from. Tests replace it to set a scene. Defaults to `startingWorld`. */
  readonly startingWorld?:
    ((seed: number, mystery: string | null, selection?: CastSelection) => WorldState) | undefined;
  /** The clock. Tests replace it to make a step fail. Defaults to the sim's `tick`. */
  readonly tick?: ((world: WorldState, minutes: number) => WorldState) | undefined;
  readonly logger?: Logger | undefined;
}

export interface WorkerHost {
  /** Handles one message from the main thread, as received (`unknown`). Never throws. */
  receive(data: unknown): void;
  /** One 100 ms step of the loop. Does nothing before `init` or while paused. Never throws. */
  step(): void;
  /** Reports an error from outside the loop (an uncaught error, an unhandled rejection). */
  reportError(error: unknown): void;
  /** Resolves once no model work is running. For tests. */
  idle(): Promise<void>;
  /** The world now, or null before `init`. For tests. */
  world(): WorldState | null;
}

interface Running {
  readonly controller: AbortController;
  readonly embeddingCache?: EmbeddingCacheData;
  readonly ref: WorldRef;
  readonly brain: Brain;
  readonly model: string;
  readonly provider: string | null;
  readonly stats: (() => QueueStats) | null;
  readonly seed: number;
  readonly mystery: string | null;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function defaultBrain(
  runId: string,
  logger: Logger,
  configuration?: BrainConfiguration,
  queueOptions: Pick<QueueOptions, "admission"> = {},
) {
  const env = loadEnv();
  const brain = createBrain(
    configuration
      ? {
          ...env,
          BRAIN_PROVIDER: configuration.provider,
          OLLAMA_URL: configuration.ollamaUrl,
          OLLAMA_MODEL: configuration.ollamaModel,
        }
      : env,
    { runId, logger, ...queueOptions },
  );
  return {
    brain,
    model: brain.model,
    provider: brain.provider,
    stats: brain.stats,
  };
}

export function createWorkerHost(options: WorkerHostOptions): WorkerHost {
  let cast = createCast(ALL_NPCS);
  const logger = options.logger ?? createLogger("bridge");
  const tick = options.tick ?? simTick;
  const moderation = options.moderation ?? configuredModeration(loadEnv());
  let mildLanguage = false;
  const continuations = new Map<NpcId, ReflectionOutcome>();
  const mindOptions = () => ({ cast, logger, moderation, mildLanguage, continuations });
  const inspectorDebugEnabled = import.meta.env?.DEV ?? isDevBuild();
  const decisionDebug = inspectorDebugEnabled ? new Map<NpcId, DecisionDebug>() : null;
  const recalled = new Map<NpcId, readonly MemoryRecord[]>();

  let dialogue = createDialogueState();
  let replyController: AbortController | null = null;
  let inputController: AbortController | null = null;
  let replySession: ConversationId | null = null;
  let suggestionVersion = 0;
  let gifts: string[] = [];
  let running: Running | null = null;
  const callBudget = createCallBudget(
    () => (running ? toTotalMinutes(running.ref.get().time) : 0),
    { maxCallsPerGameHour: options.maxCallsPerGameHour ?? loadEnv().MAX_CALLS_PER_GAME_HOUR ?? 60 },
  );
  const queueOptions = { admission: callBudget };
  let paused = false;
  let sleeping = false;
  let speed = DEFAULT_SPEED;
  const adaptiveTime = createAdaptiveTime();
  const loopState = (world: WorldState) => {
    const adaptiveTimeScale = adaptiveTime.observe(world, clock());
    return { speed: speed * adaptiveTimeScale, requestedSpeed: speed, adaptiveTimeScale, paused };
  };
  let performancePreset: PerformancePreset | null = null;
  const lastThinkStarted = new Map<NpcId, number>();
  /** Game time built up but not yet ticked, in game milliseconds (less than a minute after each step). Whole numbers
   * at whole-number speeds, so steps add up exactly. */
  let owedMs = 0;
  let sinceSnapshotMs = 0;
  let failedSteps = 0;
  const commands: PlayerCommand[] = [];
  /** Number of the last event sent. */
  let sentUpTo = 0;
  let lastThinking = "";
  /** The game minute the last round of model work started at, and the last background run. */
  let roundMinute = -1;
  let roundRunning = false;
  let backgroundMinute = -Infinity;
  const work = new Set<Promise<void>>();
  const configurations: BrainConfiguration[] = [];
  const clock = options.now ?? ((): number => performance.now());
  /** The last health probe, and whether one is out now (spec 279). */
  let probe: ProbeResult | null = null;
  let probing = false;
  let statusSteps = 0;

  function countFilterHits(state: Running): FilterObserver {
    return (hit) => {
      if (running === state && !state.controller.signal.aborted)
        state.ref.set(recordFilterHit(state.ref.get(), hit));
    };
  }

  function post(message: FromWorker): void {
    // Our own messages are checked in dev and tests, so a bad one is caught here rather than on the main thread.
    if (isDevBuild()) {
      const checked = FromWorkerSchema.safeParse(message);
      if (!checked.success)
        logger.error(`bad outgoing ${message.type}: ${describeIssues(checked.error)}`);
    }
    options.post(message);
  }

  function reportError(error: unknown, stopped = false): void {
    logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    post({ type: "error", message: messageOf(error), stopped });
  }

  /** Sends every event since the last batch, oldest first, and the thinking villagers if they changed. */
  function flush(world: WorldState): void {
    if (running && world !== running.ref.get()) return;
    if (replyController && activeConversationOf(world, PLAYER)?.id !== replySession) {
      replyController.abort();
      replyController = null;
      dialogue.pending = false;
      dialogue.partial = "";
      dialogue.options = [];
      suggestionVersion++;
    }
    const added = eventsAfter(world, sentUpTo);
    dialogue.observe(world, added);
    const last = added.at(-1);
    if (last) {
      sentUpTo = eventNumber(last.id);
      post({ type: "events", events: added });
    }
    const thinking: NpcId[] = [];
    for (const [id, npc] of entriesOf(world.npcs)) if (npc.thinking) thinking.push(id);
    thinking.sort(compareStrings);
    const key = thinking.join(",");
    if (key !== lastThinking) {
      lastThinking = key;
      post({ type: "thinking", npcIds: thinking });
    }
  }

  /** The model status for the HUD, and a health probe if the model has been quiet (spec 279). */
  function postModelStatus(state: Running): void {
    if (inspectorDebugEnabled) {
      const stats = state.stats?.(),
        budget = callBudget.stats();
      post({
        type: "performance",
        performance: {
          queued: stats?.queued ?? null,
          inFlight: stats?.inFlight ?? null,
          averageLatencyMs: stats?.averageLatencyMs ?? null,
          callsThisHour: budget.calls,
          hourBudget: budget.limit,
          fallbacks: Object.values(state.ref.get().npcs).reduce(
            (sum, npc) => sum + npc.fallbacks,
            0,
          ),
        },
      });
    }
    const input = {
      provider: state.provider,
      model: state.model,
      stats: state.stats?.() ?? null,
      probe,
    };
    post({ type: "modelStatus", status: assessModelStatus(input) });
    if (configurations.length || !shouldProbe({ ...input, now: clock(), probing })) return;
    probing = true;
    background(async () => {
      try {
        const health = await warmUpBrain(state.brain, { signal: state.controller.signal });
        if (running === state) probe = { ok: health.ok, at: clock() };
      } finally {
        if (running === state) probing = false;
      }
      if (running === state) postModelStatus(state);
    });
  }

  function postSnapshot(world: WorldState): void {
    if (running && world !== running.ref.get()) return;
    post({
      type: "snapshot",
      snapshot: { ...buildRenderSnapshot(world, loopState(world)), ...dialogue.snapshot(world) },
    });
  }

  /** Configuration waits for all old calls. Ticks continue while the old work settles. */
  function applyConfigurations(): void {
    if (work.size || !running) return;
    for (
      let configuration = configurations.shift();
      configuration;
      configuration = configurations.shift()
    ) {
      try {
        const state: Running = running;
        const next = options.createBrain
          ? options.createBrain(`game-${state.seed}`, configuration, queueOptions)
          : defaultBrain(`game-${state.seed}`, logger, configuration, queueOptions);
        running = {
          ...state,
          brain: next.brain,
          model: next.model,
          provider: next.provider ?? null,
          stats: next.stats ?? null,
        };
        probe = null;
        probing = false;
        post({ type: "brainConfigured", model: next.model });
      } catch (error) {
        post({ type: "brainConfigureFailed", message: messageOf(error) });
      }
    }
    if (running) postModelStatus(running);
  }

  /** Runs `job` beside the loop: tracked for `idle`, errors reported, never awaited by the loop. */
  function background(job: () => Promise<void>): void {
    const promise = job()
      .catch((error: unknown) => reportError(error))
      .finally(() => {
        work.delete(promise);
        if (configurations.length) applyConfigurations();
      });
    work.add(promise);
  }

  /** One owned overnight transition. Existing async work settles before the clock accelerates. */
  function sleepAtBed(state: Running, objectId: ObjectId): void {
    if (sleeping) {
      post({ type: "sleepFailed", message: "You are already resting." });
      return;
    }
    const wasPaused = paused;
    sleeping = true;
    paused = true;
    commands.length = 0;
    const pending = [...work];
    background(async () => {
      let completed = false;
      let began = false;
      try {
        await Promise.all(pending);
        if (running !== state || state.controller.signal.aborted) return;
        const profile = PERFORMANCE_PROFILES[performancePreset ?? "medium"];
        const time = await runSleepTransition(state.ref, state.brain, objectId, {
          ...mindOptions(),
          signal: state.controller.signal,
          memory: { k: profile.memories },
          thinkGapMinutes: profile.thinkGapMinutes,
          lastThinkStarted,
          onFilterHit: countFilterHits(state),
          onAdvance: () => {
            began = true;
            flush(state.ref.get());
            postSnapshot(state.ref.get());
          },
        });
        if (running !== state) return;
        const cache = options.embeddingCache?.serialize() ?? state.embeddingCache;
        const saved = serializeSave(state.ref.get(), cache ? { embeddingCache: cache } : {});
        if (saved.ok) post({ type: "autosaved", slot: "auto", data: saved.value });
        else reportError(new Error(`Morning autosave failed: ${saved.error}`));
        completed = true;
        post({ type: "sleepFinished", time });
      } catch (error) {
        if (running === state) post({ type: "sleepFailed", message: messageOf(error) });
      } finally {
        if (running === state) {
          sleeping = false;
          paused = completed || !began ? wasPaused : true;
          owedMs = 0;
          roundMinute = -1;
          flush(state.ref.get());
          postSnapshot(state.ref.get());
        }
      }
    });
  }

  /** A round of model work on the live world. If it throws, nobody is left marked as thinking forever. */
  function startRound(state: Running, minute: number): void {
    roundMinute = minute;
    roundRunning = true;
    const withBackground = minute - backgroundMinute >= BACKGROUND_EVERY_MINUTES;
    if (withBackground) backgroundMinute = minute;
    const { ref, brain } = state;
    const profile = PERFORMANCE_PROFILES[performancePreset ?? "medium"];
    background(async () => {
      try {
        await runMindStepOn(ref, brain, {
          ...mindOptions(),
          onFilterHit: countFilterHits(state),
          memory: { k: profile.memories },
          thinkGapMinutes: profile.thinkGapMinutes,
          lastThinkStarted,
          farQueueDepth: () => state.stats?.().queued.far ?? 0,
          allowThink: (world, id) =>
            performancePreset === null ||
            toTotalMinutes(world.time) - (lastThinkStarted.get(id) ?? -Infinity) >=
              profile.thinkGapMinutes,
          signal: state.controller.signal,
          onDebug: inspectorDebugEnabled
            ? (id, debug) => {
                if (running === state) decisionDebug?.set(id, debug);
              }
            : undefined,
          onMemories: (id, memories) => {
            if (running === state) recalled.set(id, memories.slice(0, 8));
          },
          onThinking: (world) => {
            adaptiveTime.observe(world, clock());
            for (const [id, npc] of entriesOf(world.npcs))
              if (npc.thinking) lastThinkStarted.set(id, toTotalMinutes(world.time));
            flush(world);
          },
        });
        if (running !== state) return;
        flush(ref.get());
        await runConversationStepOn(ref, brain, {
          ...mindOptions(),
          onFilterHit: countFilterHits(state),
          maxTurns: profile.conversationTurns,
          signal: state.controller.signal,
        });
        if (running !== state) return;
        flush(ref.get());
        if (withBackground) {
          await runBackgroundWorkOn(ref, brain, {
            ...mindOptions(),
            onFilterHit: countFilterHits(state),
            signal: state.controller.signal,
          });
          flush(ref.get());
        }
      } catch (error) {
        if (running !== state) return;
        let world = ref.get();
        for (const [id, npc] of entriesOf(world.npcs)) {
          if (npc.thinking) world = finishThinking(world, id, false);
        }
        ref.set(world);
        flush(world);
        throw error;
      } finally {
        if (running === state) roundRunning = false;
      }
    });
  }

  /** A player command. A `say` while the player is in a conversation is a line in it, and the villager answers. */
  function carryOut(state: Running, command: PlayerCommand): void {
    const world = state.ref.get();
    if (command.type === "endConversation") {
      const active = activeConversationOf(world, PLAYER);
      if (active?.id === command.conversationId) {
        replyController?.abort();
        inputController?.abort();
        inputController = null;
        replyController = null;
        dialogue.pending = false;
        dialogue.partial = "";
        dialogue.options = [];
        suggestionVersion++;
      }
    }
    if (command.type === "say" || command.type === "playerSay") {
      const conversation = activeConversationOf(world, PLAYER);
      if (command.type === "playerSay" && conversation?.id !== command.conversationId) return;
      if (conversation) {
        if (dialogue.pending || conversation.pendingOffer) return;
        dialogue.options = [];
        dialogue.partial = "";
        const version = ++suggestionVersion;
        const said = playerSay(world, conversation.id, command.text);
        if (said.ok) {
          state.ref.set(said.value.world);
          const controller = new AbortController();
          replyController = controller;
          replySession = conversation.id;
          const speaking = state.ref.get().conversations[conversation.id];
          if (speaking)
            state.ref.set({
              ...state.ref.get(),
              conversations: {
                ...state.ref.get().conversations,
                [conversation.id]: { ...speaking, replyPending: true },
              },
            });
          dialogue.pending = true;
          flush(state.ref.get());
          postSnapshot(state.ref.get());
          const received = gifts;
          gifts = [];
          background(async () => {
            try {
              await replyToPlayerOn(state.ref, conversation.id, state.brain, {
                ...mindOptions(),
                onFilterHit: countFilterHits(state),
                deferOffers: true,
                signal: controller.signal,
                justReceived: received,
                onSay: (text) => {
                  if (
                    running !== state ||
                    controller.signal.aborted ||
                    activeConversationOf(state.ref.get(), PLAYER)?.id !== conversation.id
                  )
                    return;
                  dialogue.partial = text;
                  postSnapshot(state.ref.get());
                },
              });
            } finally {
              const session = state.ref.get().conversations[conversation.id];
              if (session) {
                const cleared = { ...session };
                delete cleared.replyPending;
                state.ref.set({
                  ...state.ref.get(),
                  conversations: { ...state.ref.get().conversations, [conversation.id]: cleared },
                });
              }
              if (replyController === controller) {
                replyController = null;
                dialogue.pending = false;
                dialogue.partial = "";
              }
              flush(state.ref.get());
              postSnapshot(state.ref.get());
            }
            if (running !== state) return;
            const current = state.ref.get().conversations[conversation.id];
            if (
              PERFORMANCE_PROFILES[performancePreset ?? "medium"].quickReplies &&
              !controller.signal.aborted &&
              current?.status === "active" &&
              !current.pendingOffer?.endsConversation
            ) {
              const options = await generateQuickReplies(
                state.ref.get(),
                current,
                state.brain,
                controller.signal,
                mildLanguage,
              );
              if (
                version === suggestionVersion &&
                activeConversationOf(state.ref.get(), PLAYER)?.id === conversation.id
              ) {
                dialogue.options = options.filter((option) => {
                  const verdict = checkBlocklist(option);
                  if (!verdict.allowed)
                    countFilterHits(state)({
                      direction: "output",
                      kind: "speech",
                      category: verdict.category ?? "content",
                    });
                  return verdict.allowed;
                });
                postSnapshot(state.ref.get());
              }
            }
          });
          return;
        }
      }
    }
    const applied = applyPlayerCommand(world, command);
    state.ref.set(applied.world);
    if (applied.rejection && command.type === "resolveOffer")
      post({ type: "error", message: applied.rejection.message, stopped: false });
    if (
      !applied.rejection &&
      command.type === "give" &&
      activeConversationOf(world, PLAYER)?.participants.includes(command.to)
    ) {
      gifts.push(world.objects[command.objectId]?.name ?? command.objectId);
    }
    if (command.type === "talk" && !applied.rejection) {
      gifts = [];
      dialogue.options = [];
      suggestionVersion++;
    }
    flush(state.ref.get());
    postSnapshot(state.ref.get());
  }

  function step(): void {
    const state = running;
    if (!state) return;
    // The model's status goes out every two seconds, also while the game is paused.
    statusSteps += 1;
    if (statusSteps >= STATUS_EVERY_STEPS) {
      statusSteps = 0;
      postModelStatus(state);
    }
    if (paused || sleeping) return;
    try {
      for (
        let command = configurations.length ? undefined : commands.shift();
        command;
        command = commands.shift()
      ) {
        carryOut(state, command);
        flush(state.ref.get());
      }
      owedMs += STEP_MS * loopState(state.ref.get()).speed;
      const minutes = Math.floor(owedMs / 1000);
      if (minutes > 0) {
        owedMs -= minutes * 1000;
        const before = state.ref.get().time;
        state.ref.set(tick(state.ref.get(), minutes));
        if (crossedSaveDawn(before, state.ref.get().time)) {
          const cache = options.embeddingCache?.serialize() ?? state.embeddingCache;
          const saved = serializeSave(state.ref.get(), cache ? { embeddingCache: cache } : {});
          if (saved.ok) post({ type: "autosaved", slot: "auto", data: saved.value });
          else reportError(new Error(`Autosave failed: ${saved.error}`));
        }
        failedSteps = 0;
      }
    } catch (error) {
      failedSteps += 1;
      const stop = failedSteps >= MAX_FAILED_STEPS;
      if (stop) paused = true;
      reportError(error, stop);
    }

    const world = state.ref.get();
    flush(world);
    const minute = toTotalMinutes(world.time);
    if (
      !paused &&
      !configurations.length &&
      !roundRunning &&
      minute !== roundMinute &&
      world.outcome === null
    ) {
      startRound(state, minute);
    }
    sinceSnapshotMs += STEP_MS;
    if (sinceSnapshotMs >= SNAPSHOT_MS) {
      sinceSnapshotMs -= SNAPSHOT_MS;
      postSnapshot(world);
    }
  }

  function init(message: Extract<ToWorker, { type: "init" }>): void {
    if (running) {
      reportError(new Error("The worker has already started"));
      return;
    }
    const world = (options.startingWorld ?? startingWorld)(
      message.seed,
      message.mystery,
      message.cast,
    );
    cast = createCast(profilesForWorld(world));
    const { brain, model, provider, stats } = (
      options.createBrain ??
      ((id, configuration, settings) => defaultBrain(id, logger, configuration, settings))
    )(`game-${message.seed}`, undefined, queueOptions);
    running = {
      controller: new AbortController(),
      ref: worldRef(world),
      brain,
      model,
      provider: provider ?? null,
      stats: stats ?? null,
      seed: message.seed,
      mystery: message.mystery,
    };
    post({
      type: "ready",
      premise: world.mystery?.premise ?? null,
      seed: message.seed,
      mystery: message.mystery,
      model,
      time: world.time,
      places: sortedKeys(world.graph.locations).map((id) => ({
        id,
        name: world.graph.locations[id]?.name ?? id,
      })),
      people: castList(cast).map((profile) => ({
        id: profile.id,
        name: profile.name,
        role: profile.role,
      })),
      things: sortedKeys(world.objects).map((id) => ({
        id,
        name: world.objects[id]?.name ?? id,
        description: world.objects[id]?.description ?? "",
        container: world.objects[id]?.tags.includes("container") ?? false,
        ...(world.objects[id]?.tags.includes("bed") ? { sleepable: true } : {}),
      })),
    });
    flush(world);
    postSnapshot(world);
    postModelStatus(running);
  }

  function handle(message: ToWorker): void {
    if (message.type === "init") {
      init(message);
      return;
    }
    const state = running;
    if (!state) {
      reportError(new Error(`"${message.type}" arrived before "init"`));
      return;
    }
    switch (message.type) {
      case "sleep":
        sleepAtBed(state, message.objectId);
        return;
      case "setMildLanguage":
        mildLanguage = message.allowed;
        return;
      case "configurePerformance":
        performancePreset = message.preset;
        if (!PERFORMANCE_PROFILES[performancePreset ?? "medium"].quickReplies) {
          dialogue.options = [];
          suggestionVersion++;
        }
        post({
          type: "performanceConfigured",
          profile: PERFORMANCE_PROFILES[performancePreset ?? "medium"],
        });
        postSnapshot(state.ref.get());
        return;
      case "configureBrain":
        configurations.push(message.configuration);
        applyConfigurations();
        return;
      case "command":
        if (sleeping) return;
        if (message.command.type === "say" || message.command.type === "playerSay") {
          const verdict = checkPlayerInput(message.command.text);
          if (!verdict.allowed) {
            countFilterHits(state)({
              direction: "input",
              kind: "player",
              category: verdict.category ?? "content",
            });
            flush(state.ref.get());
            logger.info(`player input blocked (${verdict.category ?? "content"})`);
            post({ type: "error", message: PLAYER_INPUT_BLOCKED, stopped: false });
            return;
          }
        }
        if (
          moderation &&
          (message.command.type === "say" || message.command.type === "playerSay")
        ) {
          if (inputController || dialogue.pending) return;
          const command = message.command;
          const controller = new AbortController();
          const abort = () => controller.abort();
          state.controller.signal.addEventListener("abort", abort, { once: true });
          inputController = controller;
          dialogue.pending = true;
          postSnapshot(state.ref.get());
          background(async () => {
            try {
              const verdict = await moderateText(moderation, command.text, {
                direction: "input",
                kind: "player",
                signal: controller.signal,
              });
              if (running !== state || controller.signal.aborted) return;
              if (
                command.type === "playerSay" &&
                activeConversationOf(state.ref.get(), PLAYER)?.id !== command.conversationId
              )
                return;
              if (verdict.allowed) commands.push(command);
              else {
                countFilterHits(state)({
                  direction: "input",
                  kind: "player",
                  category: verdict.category ?? "content",
                });
                flush(state.ref.get());
                logger.info(
                  `player input blocked by moderation (${verdict.category ?? "content"})`,
                );
                post({
                  type: "error",
                  stopped: false,
                  message:
                    verdict.category === "moderation-unavailable"
                      ? INPUT_CHECK_UNAVAILABLE
                      : PLAYER_INPUT_BLOCKED,
                });
              }
            } finally {
              state.controller.signal.removeEventListener("abort", abort);
              if (inputController === controller) {
                inputController = null;
                if (running === state) {
                  dialogue.pending = false;
                  postSnapshot(state.ref.get());
                }
              }
            }
          });
          return;
        }
        commands.push(message.command);
        return;
      case "setSpeed":
        speed = message.minutesPerSecond;
        postSnapshot(state.ref.get());
        return;
      case "pause":
        paused = true;
        postSnapshot(state.ref.get());
        return;
      case "resume":
        if (sleeping) return;
        paused = false;
        failedSteps = 0;
        postSnapshot(state.ref.get());
        return;
      case "requestSnapshot":
        postSnapshot(state.ref.get());
        return;
      case "getJournal":
        post({ type: "journal", journal: getJournal(state.ref.get()) });
        return;
      case "save": {
        paused = true;
        // Commands received before save are part of the save point, even before the next tick.
        for (let command = commands.shift(); command; command = commands.shift())
          carryOut(state, command);
        const world = state.ref.get();
        flush(world);
        postSnapshot(world);
        const cache = options.embeddingCache?.serialize() ?? state.embeddingCache;
        const saved = serializeSave(world, cache ? { embeddingCache: cache } : {});
        if (saved.ok) post({ type: "saved", slot: message.slot, data: saved.value });
        else post({ type: "saveFailed", slot: message.slot, message: saved.error });
        return;
      }
      case "load": {
        if (sleeping) {
          post({
            type: "loadFailed",
            message: "Wait until the overnight rest finishes before loading.",
          });
          return;
        }
        const parsed = deserializeSave(message.data);
        if (!parsed.ok) {
          post({ type: "loadFailed", message: parsed.error });
          return;
        }
        const save = parsed.value;
        if (save.embeddingCache && options.embeddingCache) {
          const restored = options.embeddingCache.restore(save.embeddingCache);
          if (!restored.ok) {
            post({ type: "loadFailed", message: restored.error });
            return;
          }
        }
        inputController?.abort();
        inputController = null;
        // Each generation has its own ref. Late model answers can only touch the abandoned one.
        state.controller.abort();
        replyController?.abort();
        replyController = null;
        replySession = null;
        suggestionVersion++;
        gifts = [];
        commands.length = 0;
        dialogue = createDialogueState();
        lastThinkStarted.clear();
        recalled.clear();
        decisionDebug?.clear();
        const world = restoreSavedWorld(save);
        cast = createCast(profilesForWorld(world));
        callBudget.reset();
        adaptiveTime.reset();
        continuations.clear();
        running = {
          ...state,
          controller: new AbortController(),
          ref: worldRef(world),
          mystery: world.mystery?.seedId ?? null,
          ...(save.embeddingCache ? { embeddingCache: save.embeddingCache } : {}),
        };
        paused = true;
        owedMs = 0;
        sinceSnapshotMs = 0;
        failedSteps = 0;
        sentUpTo = world.counters.evt ?? 0;
        lastThinking = "";
        roundRunning = false;
        roundMinute = -1;
        backgroundMinute = -Infinity;
        probe = null;
        probing = false;
        statusSteps = 0;
        const snapshot = {
          ...buildLoadedSnapshot(world, loopState(world)),
          ...dialogue.snapshot(world),
        };
        post({ type: "loaded", snapshot });
        postSnapshot(world);
        post({ type: "thinking", npcIds: [] });
        postModelStatus(running);
        return;
      }
      case "inspectNpc": {
        const world = state.ref.get();
        const mind = inspectNpc(world, message.npcId, recalled.get(message.npcId));
        if (inspectorDebugEnabled && mind) {
          const debug = decisionDebug?.get(message.npcId);
          if (debug)
            mind.debug = {
              ...debug,
              claims: world.events
                .filter(
                  (event) => event.type === "claim_checked" && event.actorId === message.npcId,
                )
                .slice(-10)
                .map((event) =>
                  event.type === "claim_checked" ? `${event.category}: ${event.statement}` : "",
                ),
            };
        }
        post({ type: "npcMind", npcId: message.npcId, mind });
        return;
      }
      default:
        assertNever(message);
    }
  }

  return {
    receive(data) {
      const parsed = ToWorkerSchema.safeParse(data);
      if (!parsed.success) {
        reportError(new Error(`Bad message to the worker: ${describeIssues(parsed.error)}`));
        return;
      }
      try {
        handle(parsed.data);
      } catch (error) {
        reportError(error);
      }
    },
    step,
    reportError: (error) => reportError(error),
    async idle() {
      while (work.size > 0) await Promise.all(work);
    },
    world: () => running?.ref.get() ?? null,
  };
}
