import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { PLAYER } from "../actors";
import { knows } from "../knowledge/knowledge";
import { allFacts } from "../knowledge/registry";
import type { NameLookup } from "../perception-text";
import { relationshipOf } from "../relationships";
import type { WorldState } from "../world";

// How a run ends (spec 183). The outcome is set by a final accusation (`solved` or `wrong`, accusation.ts) or by giving
// up (`abandonMystery`); once it is set, nobody is asked to think again (`dueThinkers`). The summary is built by code
// from the world: the truth, what the player found, the lies that came out, and how the village feels about them.

/** Returns a new world whose run is `abandoned`, unless it already has an outcome or there is no mystery. O(1). */
export function abandonMystery(world: WorldState): WorldState {
  return world.mystery === null || world.outcome !== null
    ? world
    : { ...world, outcome: "abandoned" };
}

const HEADLINES = {
  solved: "Solved.",
  wrong: "Wrong.",
  abandoned: "Left unsolved.",
} as const;

/**
 * The end of the run in plain text: title and outcome, who did it, which clues the player held (✓) or missed (·), the
 * lies that came out, and where each villager stands with the player. Empty when there is no mystery. Pure; the same
 * world always gives the same text. O(F log F + X + N) for F facts, X lies and N villagers.
 */
export function endingSummary(world: WorldState, names: NameLookup): string {
  const mystery = world.mystery;
  if (mystery === null) return "";
  const name = (id: string) => (id === PLAYER ? "you" : (names.actors[id as NpcId] ?? id));
  const lines: string[] = [];
  lines.push(
    `${mystery.title}: ${world.outcome === null ? "Still open." : HEADLINES[world.outcome]}`,
  );
  lines.push(mystery.premise);

  const accusation = [...world.events].reverse().find((event) => event.type === "accused");
  if (accusation?.type === "accused") {
    lines.push(
      `You accused ${name(accusation.npcId)}${accusation.result ? ` (${accusation.result})` : ""}.`,
    );
  }
  lines.push(`The truth: it was ${name(mystery.solution.culprit)}.`);

  lines.push("Clues:");
  const clues = allFacts(world)
    .filter((fact) => fact.truth && fact.clue)
    .sort((a, b) => b.importance - a.importance || a.id.localeCompare(b.id));
  for (const fact of clues) {
    const needed = mystery.solution.requiredFactIds.includes(fact.id) ? " (needed)" : "";
    lines.push(`  ${knows(world, PLAYER, fact.id) ? "✓" : "·"} ${fact.statement}${needed}`);
  }

  const found = world.lies.filter((lie) => lie.discovered);
  lines.push(found.length ? "Lies that came out:" : "Lies that came out: none.");
  for (const lie of found) {
    lines.push(
      `  ${name(lie.speaker)} lied to ${name(lie.listener)}: "${world.facts[lie.factId]?.statement ?? lie.factId}"`,
    );
  }

  lines.push("Where you stand:");
  for (const id of sortedKeys(world.npcs)) {
    const feeling = relationshipOf(world, id, PLAYER);
    const opinion = world.npcs[id]?.opinionOfPlayer;
    lines.push(
      `  ${name(id)}: trust ${feeling.trust}, affection ${feeling.affection}${opinion ? `. "${opinion}"` : ""}`,
    );
  }
  return lines.join("\n");
}
