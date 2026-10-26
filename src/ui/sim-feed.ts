import { crossedDawn } from "@bridge/day-card";
import type { AudioCue } from "@bridge/audio-cue";
import { isInputRefusal } from "@safety/player-input";
import { signal, type Signal } from "@preact/signals";
import type { WorldInteraction } from "@bridge/world-interaction";
import type { NpcId } from "@shared/ids";
import type { ModelStatus } from "@bridge/model-status";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { Ready, SimClient } from "@bridge/sim-client";
import { ui } from "./state";
import type { WorldEvent } from "@sim/events";

// What the overlay sees of the sim (spec 264): the newest snapshot as a signal, the thinking set, and a way to listen to
// events. One feed per sim client, made when the client starts and disposed when it stops, so every component shares
// one subscription. Components never touch the client's worker; commands go through `send` and nothing else.

export interface SimFeed {
  sleep?: SimClient["sleep"];
  readonly inputRejection?: Signal<number>;
  setMildLanguage?: SimClient["setMildLanguage"];
  configurePerformance?: SimClient["configurePerformance"];
  configureBrain?: SimClient["configureBrain"];
  listSaves?: SimClient["listSaves"];
  deleteSave?: SimClient["deleteSave"];
  exportSave?: SimClient["exportSave"];
  importSave?: SimClient["importSave"];
  save?: SimClient["save"];
  load?: SimClient["load"];
  getJournal?: SimClient["getJournal"];
  inspectNpc?: SimClient["inspectNpc"];
  readonly things: ReadonlyMap<string, Ready["things"][number]>;
  readonly roles?: ReadonlyMap<string, string>;
  readonly people: ReadonlyMap<string, string>;
  readonly interaction: Signal<WorldInteraction | null>;
  readonly places: ReadonlyMap<string, string>;
  pause(): void;
  resume(): void;
  setSpeed(speed: number): void;
  /** The newest render snapshot (about four a second), or null before the first one. */
  readonly snapshot: Signal<RenderSnapshot | null>;
  /** The villagers waiting on a model call. */
  readonly thinking: Signal<readonly NpcId[]>;
  /** Whether the language model is reachable and how busy it is (spec 279); updated every 2 seconds. */
  readonly modelStatus: Signal<ModelStatus>;
  /** Calls `listener` with each batch of events; returns a function that stops listening. */
  onEvents(listener: (events: readonly WorldEvent[]) => void): () => void;
  /** Sends a player command. */
  send: SimClient["send"];
  /** Stops every subscription to the client. */
  dispose(): void;
}

export function createSimFeed(
  client: SimClient,
  ready?: Ready,
  audioCue: (cue: AudioCue) => void = () => {},
): SimFeed {
  let disposed = false;
  const heardPickups = new Set<string>();
  let journalCounts: RenderSnapshot["journalCounts"] = undefined;
  const snapshot = signal<RenderSnapshot | null>(null);
  const thinking = signal<readonly NpcId[]>([]);
  const inputRejection = signal(0);
  const modelStatus = signal<ModelStatus>(startingModelStatus(ready));
  const loaded = client.onLoaded?.((restored) => {
    snapshot.value = restored;
    ui.dayCard.value = null;
    journalCounts = restored.journalCounts;
    heardPickups.clear();
    thinking.value = [];
    ui.journalUnread.value = false;
    ui.selectedRumor.value = null;
    ui.worldRevision.value++;
    ui.close();
  });
  const stops = [
    ...(loaded ? [loaded] : []),
    client.onEvents((events) => {
      for (const event of events) {
        if (
          event.actorId === "player" &&
          event.type === "picked_up" &&
          !heardPickups.has(event.id)
        ) {
          heardPickups.add(event.id);
          if (heardPickups.size > 512) heardPickups.delete(heardPickups.values().next().value!);
          audioCue("pickup");
        }
        if (event.actorId === "player" && event.type === "action_rejected")
          ui.toast(event.reason, "warning");
        if (event.actorId === "player" && event.type === "used") ui.toast(event.result);
        if (event.actorId === "player" && event.type === "narrated") ui.toast(event.text);
      }
    }),
    client.onModelStatus((status) => {
      modelStatus.value = status;
    }),
    client.onError((error) => {
      if (isInputRefusal(error.message)) inputRejection.value++;
      ui.toast(simErrorMessage(error.message, import.meta.env.DEV), "warning");
    }),
    client.onSnapshot((next) => {
      const before = snapshot.peek();
      if (before && !ui.sleeping.peek() && !next.outcome && crossedDawn(before.time, next.time))
        ui.dayCard.value = next.time.day;
      if (next.journalCounts) {
        if (journalCounts) {
          const clue = next.journalCounts.clues > journalCounts.clues;
          const rumor = next.journalCounts.rumors > journalCounts.rumors;
          if (clue) {
            ui.toast("New clue", "clue");
            audioCue("new-clue");
          }
          if (rumor) ui.toast("New rumor", "rumor");
          if ((clue || rumor) && ui.openPanel.peek() !== "journal") ui.journalUnread.value = true;
        }
        journalCounts = next.journalCounts;
      }
      snapshot.value = next;
    }),
    client.onThinking((ids) => {
      thinking.value = ids;
    }),
  ];
  // A component that mounts late still gets a picture straight away.
  client.requestSnapshot();
  return {
    inputRejection,
    listSaves: () => client.listSaves(),
    deleteSave: (slot) => client.deleteSave(slot),
    exportSave: (slot) => client.exportSave(slot),
    importSave: (slot, json) => client.importSave(slot, json),
    setMildLanguage: (allowed) => client.setMildLanguage?.(allowed),
    configureBrain: (configuration) => client.configureBrain(configuration),
    configurePerformance: (preset) => client.configurePerformance(preset),
    sleep: client.sleep ? (objectId) => client.sleep!(objectId) : undefined,
    save: (slot) => client.save(slot),
    load: (slot) => client.load(slot),
    getJournal: () => client.getJournal(),
    inspectNpc: (id) => client.inspectNpc(id),
    things: new Map(ready?.things.map((thing) => [thing.id, thing])),
    roles: new Map(ready?.people.map(({ id, role }) => [id, role ?? "Villager"])),
    people: new Map(ready?.people.map(({ id, name }) => [id, name])),
    interaction: signal<WorldInteraction | null>(null),
    places: new Map(ready?.places.map(({ id, name }) => [id, name])),
    pause: () => {
      if (!disposed) client.pause();
    },
    resume: () => {
      if (!disposed) client.resume();
    },
    setSpeed: (speed) => {
      if (!disposed) client.setSpeed(speed);
    },
    snapshot,
    thinking,
    modelStatus,
    onEvents: (listener) => client.onEvents(listener),
    send: (command) => client.send(command),
    dispose() {
      disposed = true;
      for (const stop of stops) stop();
    },
  };
}

export function simErrorMessage(message: string, dev: boolean): string {
  if (isInputRefusal(message)) return message;
  return dev ? message : "Something went wrong in the village simulation.";
}

/**
 * What the dot shows until the first status message from the worker arrives (it is sent with `ready`, before the feed
 * exists): the offline brains are offline, anything else is being checked.
 */
export function startingModelStatus(ready: Ready | undefined): ModelStatus {
  const model = ready?.model ?? "mock";
  const offline = model === "mock" || model === "replay";
  return {
    state: offline ? "offline" : "checking",
    model,
    queued: 0,
    inFlight: 0,
    averageLatencyMs: 0,
  };
}
