import type { JournalView } from "./journal-view";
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
  save(): Promise<string>;
  /** Each listener method returns a function that removes the listener. */
  onSnapshot(listener: (snapshot: RenderSnapshot) => void): () => void;
  onEvents(listener: (events: readonly WorldEvent[]) => void): () => void;
  onThinking(listener: (npcIds: readonly NpcId[]) => void): () => void;
  /** Whether the language model is reachable and how busy it is, every 2 seconds (spec 279). */
  onModelStatus(listener: (status: ModelStatus) => void): () => void;
  onError(listener: (error: SimError) => void): () => void;
  /** Stops the worker. Pending requests are rejected. */
  stop(): void;
}

export interface SimClientOptions {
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
  const logger = options.logger ?? createLogger("sim-client");
  const snapshots = listeners<RenderSnapshot>();
  const events = listeners<readonly WorldEvent[]>();
  const thinking = listeners<readonly NpcId[]>();
  const errors = listeners<SimError>();
  const modelStatuses = listeners<ModelStatus>();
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
      case "modelStatus":
        modelStatuses.emit(message.status);
        return;
      case "error":
        fail({ message: message.message, stopped: message.stopped });
        return;
      case "journal":
        journals.shift()?.resolve(message.journal);
        return;
      case "saved":
        saves.shift()?.resolve(message.data);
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
    start({ seed, mystery }) {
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
        started.postMessage({ type: "init", seed, mystery });
      });
    },
    send: (command) => post({ type: "command", command }),
    setSpeed: (minutesPerSecond) => post({ type: "setSpeed", minutesPerSecond }),
    pause: () => post({ type: "pause" }),
    resume: () => post({ type: "resume" }),
    requestSnapshot: () => post({ type: "requestSnapshot" }),
    inspectNpc: (npcId) => request(minds, { type: "inspectNpc", npcId }),
    getJournal: () => request(journals, { type: "getJournal" }),
    save: () => request(saves, { type: "save" }),
    onSnapshot: (listener) => snapshots.add(listener),
    onEvents: (listener) => events.add(listener),
    onThinking: (listener) => thinking.add(listener),
    onModelStatus: (listener) => modelStatuses.add(listener),
    onError: (listener) => errors.add(listener),
    stop() {
      worker?.terminate();
      worker = null;
      const stopped = new Error("The sim client stopped");
      starting?.reject(stopped);
      starting = null;
      for (const waiting of [...minds.splice(0), ...saves.splice(0), ...journals.splice(0)])
        waiting.reject(stopped);
    },
  };
}
