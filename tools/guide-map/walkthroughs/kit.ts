// Small helpers the walkthroughs share: the starter village (with or without the mystery), names for it, a brain
// that answers from a script and records what it was asked, and ways to show real output short and readable.

import { createMockBrain, type MockCallInfo } from "@brain/adapters/mock";
import type { Brain, ThinkRequest } from "@brain/types";
import { STOLEN_RELIC } from "@content/mysteries/stolen-relic";
import { STARTER_NPCS } from "@content/npcs";
import { castList, createCast } from "@minds/cast";
import type { ActorId } from "@sim/actors";
import { describeEvent } from "@sim/event-text";
import type { WorldEvent } from "@sim/events";
import { applyMysterySeed } from "@sim/mystery/apply";
import { buildNames, type NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { createStarterWorld } from "../../shared/starter-world";

export const SEED = 42;
export const cast = createCast(STARTER_NPCS);

/** The starter village at Day 1, 06:00. */
export const village = (seed = SEED): WorldState => createStarterWorld(seed);

/** The starter village with the stolen relic applied. */
export const relicVillage = (seed = SEED): WorldState =>
  applyMysterySeed(createStarterWorld(seed), STOLEN_RELIC);

export const namesOf = (world: WorldState): NameLookup => buildNames(world, castList(cast));

/** A value as indented JSON, cut to `max` characters. */
export function show(value: unknown, max = 900): string {
  if (value === undefined) return "(nothing)";
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Lines joined, for a step's `show`. */
export const lines = (...parts: readonly string[]): string => parts.join("\n");

/** Events as the sentences the transcript uses. */
export function told(
  world: WorldState,
  events: readonly WorldEvent[],
  viewpoint: ActorId | null = null,
): string {
  const names = namesOf(world);
  return events.map((e) => describeEvent(e, names, viewpoint)).join("\n");
}

/** The events added between two worlds. */
export function added(before: WorldState, after: WorldState): WorldEvent[] {
  const ids = new Set(before.events.map((e) => e.id));
  return after.events.filter((e) => !ids.has(e.id));
}

/** One question a recording brain was asked, and how it went. */
export interface Asked {
  readonly purpose: string;
  readonly system: string;
  readonly user: string;
  /** What came back: the checked value as JSON, or the error. */
  readonly result: string;
  readonly ok: boolean;
}

/**
 * A brain that answers from `answer` (return undefined for no answer) and records every question, so a walkthrough
 * can show the prompt and the reply. Replies still go through the brain's real checking and one retry.
 */
export function recordingBrain(answer: (call: MockCallInfo) => unknown): {
  brain: Brain;
  asked: Asked[];
} {
  const mock = createMockBrain(answer);
  const asked: Asked[] = [];
  const brain: Brain = {
    async think<T>(request: ThinkRequest<T>) {
      const result = await mock.think(request);
      asked.push({
        purpose: request.purpose,
        system: request.system,
        user: request.messages.map((m) => m.content).join("\n\n"),
        ok: result.ok,
        result: result.ok
          ? JSON.stringify(result.value.value, null, 2)
          : `${result.error.kind}: ${result.error.message}`,
      });
      return result;
    },
  };
  return { brain, asked };
}

/** The villager a prompt is written for, from "You are Mara, …". */
export const whoIn = (text: string): string => /You are (\w+)/.exec(text)?.[1] ?? "";
