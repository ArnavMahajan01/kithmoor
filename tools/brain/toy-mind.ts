import { z } from "zod";
import type { Brain } from "@brain/index";
import { STARTER_NPCS } from "@content/npcs";
import { locationId } from "@shared/ids";
import { performAction } from "@sim/actions/executor";
import type { Action } from "@sim/actions/types";
import { markPerceived, perceive } from "@sim/perception";
import { buildNames, renderPerception } from "@sim/perception-text";
import { dueThinkers, tick } from "@sim/scheduler";
import { scheduleNextThink } from "@sim/think-schedule";
import type { WorldState } from "@sim/world";

// A deliberately tiny stand-in for the minds phase: each round, every villager who is due asks the brain what to do
// and the answer is turned into one action. It exists so the brain can be tried against the real simulation (replay
// reproduces a world, the brain-check tool shows a run) before the real prompts and decisions are built.
// Throwaway: the minds phase (src/minds) replaces it.

export const TOY_PURPOSE = "toy-decision";

export function toyDecisionSchema(placeIds: readonly string[]) {
  const [first, ...rest] = placeIds;
  if (first === undefined) throw new Error("the world has no locations");
  return z.strictObject({
    kind: z.enum(["walk", "say", "wait"]).describe("walk to a place, say something, or wait"),
    place: z.enum([first, ...rest]).describe("where to walk (ignored unless kind is walk)"),
    text: z.string().max(80).describe("what to say (ignored unless kind is say)"),
  });
}

function toAction(decision: {
  kind: "walk" | "say" | "wait";
  place: string;
  text: string;
}): Action {
  switch (decision.kind) {
    case "walk":
      return { type: "move_to", to: locationId(decision.place) };
    case "say":
      return { type: "say", text: decision.text.trim() === "" ? "Hello." : decision.text };
    case "wait":
      return { type: "wait", minutes: 30, activity: "resting" };
  }
}

/**
 * Runs `rounds` rounds of 30 game minutes. A brain error (timeout, invalid output) is not fatal: that villager simply
 * does nothing this round, as the architecture requires. Returns the final world.
 */
export async function runToyMinds(
  start: WorldState,
  brain: Brain,
  rounds: number,
): Promise<WorldState> {
  const names = buildNames(start, STARTER_NPCS);
  const schema = toyDecisionSchema(Object.keys(start.graph.locations));
  let world = start;

  for (let round = 0; round < rounds; round += 1) {
    for (const id of dueThinkers(world)) {
      const perception = perceive(world, id);
      world = markPerceived(world, id, perception);

      const result = await brain.think({
        purpose: TOY_PURPOSE,
        promptVersion: "toy@1",
        system: `You are ${names.actors[id] ?? "a villager"}. Choose one thing to do.`,
        messages: [{ role: "user", content: renderPerception(perception, names) }],
        schema,
        priority: "near",
      });

      if (result.ok) world = performAction(world, id, toAction(result.value.value)).world;
      world = scheduleNextThink(world, id, "thought");
    }
    world = tick(world, 30);
  }
  return world;
}
