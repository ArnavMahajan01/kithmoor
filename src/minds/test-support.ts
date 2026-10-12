import type { MockHandler } from "@brain/adapters/mock";
import type { Brain, ThinkRequest } from "@brain/types";
import { STARTER_NPCS } from "@content/npcs";
import { PLAYER } from "@sim/actors";
import type { NpcId } from "@shared/ids";
import { locationId, npcId } from "@shared/ids";
import type { Logger } from "@shared/logger";
import type { WorldState } from "@sim/world";
import { starterWorld } from "@sim/test-world";
import { createCast } from "./cast";
import type { Decision } from "./decide/schema";

// Helpers for minds tests only: the starter village and cast, and a ready-made decision.

export const cast = createCast(STARTER_NPCS);
export const mara = npcId("npc:mara");
export const tom = npcId("npc:tom");
export const elda = npcId("npc:elda");
export const CHAPEL = locationId("loc:chapel");

export function world(seed = 1): WorldState {
  return starterWorld(seed);
}

/** A decision that does nothing but think. */
export const QUIET: Decision = { thought: "All is calm.", intent: "carry on", say: null, plan: [] };

export const decision = (overrides: Partial<Decision> = {}): Decision => ({
  ...QUIET,
  ...overrides,
});

/** Puts a villager at a place, leaving everything else alone. */
export function moveNpc(
  w: WorldState,
  id: NpcId,
  location: WorldState["npcs"][NpcId]["location"],
): WorldState {
  const npc = w.npcs[id];
  if (!npc) throw new Error(`no villager ${id}`);
  return { ...w, npcs: { ...w.npcs, [id]: { ...npc, location } } };
}

export { PLAYER };

/** A mock handler that answers each villager from `answers` by name, found in the prompt. A missing name means no reply. */
export function answerByName(answers: Readonly<Record<string, Decision | undefined>>): MockHandler {
  return (call) => {
    const system = call.messages[0]?.content ?? "";
    const name = /You are (\w+), a villager/.exec(system)?.[1];
    return name === undefined ? undefined : answers[name];
  };
}

/** Wraps a brain and remembers every request, so a test can see what was asked and how. */
export function recording(inner: Brain): Brain & { readonly requests: ThinkRequest<unknown>[] } {
  const requests: ThinkRequest<unknown>[] = [];
  return {
    requests,
    think: (request) => {
      requests.push(request);
      return inner.think(request);
    },
  };
}

/** A logger that keeps warnings instead of printing them, so a test can check them and the output stays quiet. */
export function captureLogger(): Logger & { readonly warnings: string[] } {
  const warnings: string[] = [];
  const ignore = () => undefined;
  return {
    warnings,
    debug: ignore,
    info: ignore,
    error: ignore,
    warn: (...args: unknown[]) => warnings.push(args.map(String).join(" ")),
  };
}
