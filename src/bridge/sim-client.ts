import type { CastSelection } from "@shared/cast-selection";
import type { WorkerPerformance } from "./worker-performance";
import type { PerformancePreset, PerformanceProfile } from "./performance-preset";
import { BrainConfigurationSchema, type BrainConfiguration } from "./brain-configuration";
import { deserializeSave } from "@persistence/serialize";
import { listSaveSlots, type SaveSlotSummary } from "./save-slots";
import { createSaveStore, type SaveStore } from "@persistence/idb-store";
import type { SaveSlot } from "@persistence/save-slot";
import type { JournalView } from "./journal-view";
import type { GameTime } from "@sim/clock";
import type { ObjectId } from "@shared/ids";
import type { NpcId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import type { WorldEvent } from "@sim/events";
import type { PlayerCommand } from "@sim/player/commands";
import type { ModelStatus } from "./model-status";
import type { NpcMind } from "./npc-mind";
import { describeIssues, FromWorkerSchema, type FromWorker, type ToWorker } from "./protocol";
import type { RenderSnapshot } from "./render-snapshot";

// The small API the game and UI use to reach the simulation (spec 202). It starts the sim worker, sends it typed
// messages, and hands what comes back to whoever listens, after checking each message with `FromWorkerSchema`. No
// Phaser here: the game's scenes and the UI's panels both build on this.

/** What the client needs from a worker; a real `Worker` has it. Tests pass an in-process one. */
export interface WorkerLike {
  postMessage(message: ToWorker): void;
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null;
  terminate(): void;
}

export type Ready = Extract<FromWorker, { type: "ready" }>;

export interface StartOptions {
  readonly cast?: CastSelection | undefined;
  readonly seed: number;
  /** A mystery id, or null for the village without one. */
  readonly mystery: string | null;
}

/** What went wrong, and whether the worker's loop stopped because of it. */
export interface SimError {
  readonly message: string;
  readonly stopped: boolean;
}

export interface SimClient {
  sleep?(objectId: ObjectId): Promise<GameTime>;
  setMildLanguage?(allowed: boolean): void;
  configurePerformance(preset: PerformancePreset): Promise<PerformanceProfile>;
  configureBrain(configuration: BrainConfiguration): Promise<string>;
  getJournal(): Promise<JournalView>;
  /** Starts the worker and the world. Resolves on `ready`; rejects if the worker fails first. Call once. */
  start(options: StartOptions): Promise<Ready>;
  /** Something the player does. */
  send(command: PlayerCommand): void;
  setSpeed(minutesPerSecond: number): void;
  pause(): void;
  resume(): void;
  requestSnapshot(): void;
  /** One villager's mind (spec 205); null if there is no such villager. */
  inspectNpc(npcId: NpcId): Promise<NpcMind | null>;
  /** The world as JSON. */
  save(slot?: SaveSlot): Promise<string>;
  load(slot: SaveSlot): Promise<void>;
  listSaves(): Promise<SaveSlotSummary[]>;
  deleteSave(slot: SaveSlot): Promise<void>;
  exportSave(slot: SaveSlot): Promise<string>;
  importSave(slot: SaveSlot, json: string): Promise<void>;
  onLoaded(listener: (snapshot: RenderSnapshot) => void): () => void;
  /** Each listener method returns a function that removes the listener. */
  onSnapshot(listener: (snapshot: RenderSnapshot) => void): () => void;
  onEvents(listener: (events: readonly WorldEvent[]) => void): () => void;
  onThinking(listener: (npcIds: readonly NpcId[]) => void): () => void;
  /** Whether the language model is reachable and how busy it is, every 2 seconds (spec 279). */
  onPerformance?(listener: (performance: WorkerPerformance) => void): () => void;
  onModelStatus(listener: (status: ModelStatus) => void): () => void;
  onError(listener: (error: SimError) => void): () => void;
  /** Stops the worker. Pending requests are rejected. */
  stop(): void;
}

export interface SimClientOptions {
  /** Main-thread storage; tests may supply an isolated database. */
  readonly saveStore?: SaveStore;
  /** Defaults to the real sim worker, bundled by Vite. */
  readonly createWorker?: (() => WorkerLike) | undefined;
  readonly logger?: Logger | undefined;
}

function startSimWorker(): WorkerLike {
  return new Worker(new URL("./sim-worker.ts", import.meta.url), { type: "module" });
}

/** A set of listeners for one kind of message. */
function listeners<T>() {
  const set = new Set<(value: T) => void>();
  return {
    add(listener: (value: T) => void): () => void {
      set.add(listener);
      return () => set.delete(listener);
    },
    emit(value: T): void {
      for (const listener of set) listener(value);
    },
  };
}

/** Requests answered in the order they were sent (the worker handles messages one at a time). */
interface Waiting<T> {
  resolve(value: T): void;
  reject(error: Error): void;
}

export function createSimClient(options: SimClientOptions = {}): SimClient {
  const saveStore = options.saveStore ?? createSaveStore();
  const logger = options.logger ?? createLogger("sim-client");
  const snapshots = listeners<RenderSnapshot>();
  const loaded = listeners<RenderSnapshot>();
  const loads: Waiting<void>[] = [];
  const sleeps: Waiting<GameTime>[] = [];
  const performanceRequests: Waiting<PerformanceProfile>[] = [];
  const configurations: Waiting<string>[] = [];
  const events = listeners<readonly WorldEvent[]>();
  const thinking = listeners<readonly NpcId[]>();
  const errors = listeners<SimError>();
  const modelStatuses = listeners<ModelStatus>();
  const performances = listeners<WorkerPerformance>();
  const minds: Waiting<NpcMind | null>[] = [];
  const saves: Waiting<string>[] = [];
  const journals: Waiting<JournalView>[] = [];
  let starting: Waiting<Ready> | null = null;
  let worker: WorkerLike | null = null;

  function fail(error: SimError): void {
    logger.error(`sim worker: ${error.message}${error.stopped ? " (loop stopped)" : ""}`);
    if (starting) {
      starting.reject(new Error(error.message));
      starting = null;
    }
    errors.emit(error);
  }

  function receive(message: FromWorker): void {
    switch (message.type) {
      case "performanceConfigured":
        performanceRequests.shift()?.resolve(message.profile);
        return;
      case "brainConfigured":
        configurations.shift()?.resolve(message.model);
        return;
      case "brainConfigureFailed":
        configurations.shift()?.reject(new Error(message.message));
        return;
      case "ready":
        starting?.resolve(message);
        starting = null;
        return;
      case "snapshot":
        snapshots.emit(message.snapshot);
        return;
      case "events":
        events.emit(message.events);
        return;
      case "thinking":
        thinking.emit(message.npcIds);
        return;
      case "performance":
        performances.emit(message.performance);
        return;
      case "modelStatus":
        modelStatuses.emit(message.status);
        return;
      case "error":
        fail({ message: message.message, stopped: message.stopped });
        return;
      case "sleepFinished":
        sleeps.shift()?.resolve(message.time);
        return;
      case "sleepFailed":
        sleeps.shift()?.reject(new Error(message.message));
        return;
      case "journal":
        journals.shift()?.resolve(message.journal);
        return;
      case "saved":
        saves.shift()?.resolve(message.data);
        return;
      case "loaded":
        loaded.emit(message.snapshot);
        loads.shift()?.resolve();
        return;
      case "loadFailed":
        loads.shift()?.reject(new Error(message.message));
        return;
      case "autosaved":
        void saveStore
          .put("auto", message.data)
          .then((stored) => {
            if (!stored.ok) fail({ message: `Autosave failed: ${stored.error}`, stopped: false });
          })
          .catch((error: unknown) =>
            fail({
              message: `Autosave failed: ${error instanceof Error ? error.message : String(error)}`,
              stopped: false,
            }),
          );
        return;
      case "saveFailed":
        saves.shift()?.reject(new Error(message.message));
        return;
      case "npcMind":
        minds.shift()?.resolve(message.mind);
        return;
      default: {
        const unhandled: never = message;
        logger.warn("unhandled message", unhandled);
      }
    }
  }

  function post(message: ToWorker): void {
    if (!worker) throw new Error("The sim client has not started");
    worker.postMessage(message);
  }

  function request<T>(queue: Waiting<T>[], message: ToWorker): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push({ resolve, reject });
      post(message);
    });
  }

  return {
    start({ seed, mystery, cast }) {
      if (worker) return Promise.reject(new Error("The sim client has already started"));
      const started = (options.createWorker ?? startSimWorker)();
      worker = started;
      started.onmessage = (event) => {
        const parsed = FromWorkerSchema.safeParse(event.data);
        if (!parsed.success) {
          fail({
            message: `Bad message from the worker: ${describeIssues(parsed.error)}`,
            stopped: false,
          });
          return;
        }
        receive(parsed.data);
      };
      // The worker could not load or run its script at all (spec 206).
      started.onerror = (event) => {
        event.preventDefault();
        fail({ message: event.message || "The sim worker failed to start", stopped: true });
      };
      started.onmessageerror = () =>
        fail({ message: "A message from the worker could not be read", stopped: false });
      return new Promise<Ready>((resolve, reject) => {
        starting = { resolve, reject };
        started.postMessage({ type: "init", seed, mystery, ...(cast ? { cast } : {}) });
      });
    },
    sleep: (objectId) =>
      sleeps.length
        ? Promise.reject(new Error("You are already resting."))
        : request(sleeps, { type: "sleep", objectId }),
    configurePerformance: (preset) =>
      request(performanceRequests, { type: "configurePerformance", preset }),
    async configureBrain(configuration) {
      const checked = BrainConfigurationSchema.safeParse(configuration);
      if (!checked.success) throw new Error("Invalid model configuration");
      return request(configurations, { type: "configureBrain", configuration: checked.data });
    },
    send: (command) => post({ type: "command", command }),
    setMildLanguage: (allowed) => post({ type: "setMildLanguage", allowed }),
    setSpeed: (minutesPerSecond) => post({ type: "setSpeed", minutesPerSecond }),
    pause: () => post({ type: "pause" }),
    resume: () => post({ type: "resume" }),
    requestSnapshot: () => post({ type: "requestSnapshot" }),
    inspectNpc: (npcId) => request(minds, { type: "inspectNpc", npcId }),
    getJournal: () => request(journals, { type: "getJournal" }),
    async save(slot = "manual-1") {
      const data = await request(saves, { type: "save", slot });
      const stored = await saveStore.put(slot, data);
      if (!stored.ok) throw new Error(stored.error);
      return data;
    },
    async importSave(slot, json) {
      const checked = deserializeSave(json);
      if (!checked.ok) throw new Error(checked.error);
      const stored = await saveStore.put(slot, JSON.stringify(checked.value));
      if (!stored.ok) throw new Error(stored.error);
    },
    async deleteSave(slot) {
      const removed = await saveStore.delete(slot);
      if (!removed.ok) throw new Error(removed.error);
    },
    async exportSave(slot) {
      const stored = await saveStore.get(slot);
      if (!stored.ok) throw new Error(stored.error);
      if (stored.value === undefined) throw new Error("This slot is empty.");
      const json = typeof stored.value === "string" ? stored.value : JSON.stringify(stored.value);
      if (typeof json !== "string") throw new Error("This save could not be exported.");
      return json;
    },
    async listSaves() {
      const listed = await listSaveSlots(saveStore);
      if (!listed.ok) throw new Error(listed.error);
      return listed.value;
    },
    async load(slot) {
      const stored = await saveStore.get(slot);
      if (!stored.ok) throw new Error(stored.error);
      if (typeof stored.value !== "string")
        throw new Error("This save can't be loaded: missing or invalid slot.");
      await request(loads, { type: "load", data: stored.value });
    },
    onLoaded: (listener) => loaded.add(listener),
    onSnapshot: (listener) => snapshots.add(listener),
    onEvents: (listener) => events.add(listener),
    onThinking: (listener) => thinking.add(listener),
    onPerformance: (listener) => performances.add(listener),
    onModelStatus: (listener) => modelStatuses.add(listener),
    onError: (listener) => errors.add(listener),
    stop() {
      void saveStore
        .close()
        .catch((error: unknown) => logger.warn("Closing save storage failed", error));
      worker?.terminate();
      worker = null;
      const stopped = new Error("The sim client stopped");
      starting?.reject(stopped);
      starting = null;
      for (const waiting of [
        ...minds.splice(0),
        ...saves.splice(0),
        ...journals.splice(0),
        ...loads.splice(0),
        ...sleeps.splice(0),
        ...performanceRequests.splice(0),
        ...configurations.splice(0),
      ])
        waiting.reject(stopped);
    },
  };
}
