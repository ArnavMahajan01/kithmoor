import { getJournal } from "./journal-view";
import { describe, expect, it } from "vitest";
import { assertNever } from "@shared/assert-never";
import { npcId, objectId } from "@shared/ids";
import { buildRenderSnapshot } from "./render-snapshot";
import { inspectNpc } from "./npc-mind";
import { startingWorld } from "./starting-world";
import {
  FromWorkerSchema,
  MAX_SPEED,
  ToWorkerSchema,
  type FromWorker,
  type ToWorker,
} from "./protocol";

const world = startingWorld(1, "stolen-relic");
const MARA = npcId("npc:mara");

// One example per message type. The mapped types make a new message type a compile error until it has an example.
const TO_WORKER: { [K in ToWorker["type"]]: Extract<ToWorker, { type: K }> } = {
  sleep: { type: "sleep", objectId: objectId("obj:inn-bed") },
  setMildLanguage: { type: "setMildLanguage", allowed: true },
  configureBrain: {
    type: "configureBrain",
    configuration: { provider: "ollama", ollamaUrl: "http://localhost:11434", ollamaModel: "test" },
  },
  configurePerformance: { type: "configurePerformance", preset: "low" },
  getJournal: { type: "getJournal" },
  init: { type: "init", seed: 1, mystery: "stolen-relic" },
  command: { type: "command", command: { type: "talk", to: MARA } },
  setSpeed: { type: "setSpeed", minutesPerSecond: 5 },
  pause: { type: "pause" },
  resume: { type: "resume" },
  requestSnapshot: { type: "requestSnapshot" },
  save: { type: "save", slot: "manual-1" },
  load: { type: "load", data: "{}" },
  inspectNpc: { type: "inspectNpc", npcId: MARA },
};

const FROM_WORKER: { [K in FromWorker["type"]]: Extract<FromWorker, { type: K }> } = {
  sleepFinished: { type: "sleepFinished", time: { day: 2, minute: 360 } },
  sleepFailed: { type: "sleepFailed", message: "You can sleep here at night." },
  brainConfigured: { type: "brainConfigured", model: "test" },
  brainConfigureFailed: { type: "brainConfigureFailed", message: "Unavailable" },
  performanceConfigured: {
    type: "performanceConfigured",
    profile: { memories: 4, thinkGapMinutes: 60, conversationTurns: 4, quickReplies: false },
  },
  loaded: { type: "loaded", snapshot: buildRenderSnapshot(world, { speed: 1, paused: true }) },
  loadFailed: { type: "loadFailed", message: "Invalid save" },
  journal: { type: "journal", journal: getJournal(world) },
  ready: {
    type: "ready",
    seed: 1,
    mystery: "stolen-relic",
    model: "mock",
    time: world.time,
    places: [{ id: world.player.location, name: "Village Square" }],
    people: [{ id: MARA, name: "Mara" }],
    things: [],
  },
  snapshot: { type: "snapshot", snapshot: buildRenderSnapshot(world, { speed: 1, paused: false }) },
  events: { type: "events", events: world.events.slice(0, 3) },
  thinking: { type: "thinking", npcIds: [MARA] },
  performance: {
    type: "performance",
    performance: {
      queued: null,
      inFlight: null,
      averageLatencyMs: null,
      callsThisHour: 0,
      hourBudget: 60,
      fallbacks: 0,
    },
  },
  modelStatus: {
    type: "modelStatus",
    status: { state: "ready", model: "qwen2.5:1.5b", queued: 0, inFlight: 0, averageLatencyMs: 0 },
  },
  error: { type: "error", message: "boom", stopped: false },
  saved: { type: "saved", slot: "manual-1", data: "{}" },
  autosaved: { type: "autosaved", slot: "auto", data: "{}" },
  saveFailed: { type: "saveFailed", slot: "manual-1", message: "Invalid save" },
  npcMind: { type: "npcMind", npcId: MARA, mind: inspectNpc(world, MARA) },
};

/** A switch over every message type, as the worker and the client have; the test checks it handles each one. */
function labelTo(message: ToWorker): string {
  switch (message.type) {
    case "sleep":
    case "setMildLanguage":
    case "configureBrain":
    case "configurePerformance":
    case "getJournal":
    case "init":
    case "command":
    case "setSpeed":
    case "pause":
    case "resume":
    case "requestSnapshot":
    case "save":
    case "load":
    case "inspectNpc":
      return message.type;
    default:
      return assertNever(message);
  }
}

function labelFrom(message: FromWorker): string {
  switch (message.type) {
    case "sleepFinished":
    case "sleepFailed":
    case "performance":
    case "brainConfigured":
    case "brainConfigureFailed":
    case "performanceConfigured":
    case "journal":
    case "ready":
    case "snapshot":
    case "events":
    case "thinking":
    case "modelStatus":
    case "error":
    case "loaded":
    case "loadFailed":
    case "saved":
    case "saveFailed":
    case "autosaved":
    case "npcMind":
      return message.type;
    default:
      return assertNever(message);
  }
}

describe("worker protocol", () => {
  it("has an example for every message type in each direction, and each parses", () => {
    expect(Object.keys(TO_WORKER).sort()).toEqual(
      ToWorkerSchema.options.map((option) => option.shape.type.value).sort(),
    );
    expect(Object.keys(FROM_WORKER).sort()).toEqual(
      FromWorkerSchema.options.map((option) => option.shape.type.value).sort(),
    );
    for (const message of Object.values(TO_WORKER)) {
      expect(ToWorkerSchema.parse(message)).toEqual(message);
      expect(labelTo(message)).toBe(message.type);
    }
    for (const message of Object.values(FROM_WORKER)) {
      expect(FromWorkerSchema.parse(message)).toEqual(message);
      expect(labelFrom(message)).toBe(message.type);
    }
  });

  it("survives a structured clone unchanged, as postMessage sends it", () => {
    for (const message of [...Object.values(TO_WORKER), ...Object.values(FROM_WORKER)]) {
      expect(structuredClone(message)).toEqual(message);
    }
  });

  it("refuses unknown types, extra fields, bad ids and out-of-range speeds", () => {
    expect(ToWorkerSchema.safeParse({ type: "explode" }).success).toBe(false);
    expect(ToWorkerSchema.safeParse({ type: "pause", now: true }).success).toBe(false);
    expect(ToWorkerSchema.safeParse({ type: "inspectNpc", npcId: "mara" }).success).toBe(false);
    expect(ToWorkerSchema.safeParse({ type: "setSpeed", minutesPerSecond: 0 }).success).toBe(false);
    expect(
      ToWorkerSchema.safeParse({ type: "setSpeed", minutesPerSecond: MAX_SPEED + 1 }).success,
    ).toBe(false);
    expect(
      ToWorkerSchema.safeParse({ type: "command", command: { type: "fly", to: "loc:moon" } })
        .success,
    ).toBe(false);
    expect(FromWorkerSchema.safeParse({ type: "error", message: "x" }).success).toBe(false);
  });
});
