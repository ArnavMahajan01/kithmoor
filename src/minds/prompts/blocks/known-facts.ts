import type { NpcId } from "@shared/ids";
import { believedFacts } from "@sim/knowledge/knowledge";
import { secrecyOf, type Secrecy } from "@sim/knowledge/secrets";
import type { WorldState } from "@sim/world";
import { block } from "../helpers";

// What the villager actually knows (spec 145): the facts they hold and believe, so what they say can be grounded in it.
// Secrets are marked so the villager keeps them; a `will_lie` secret also says they may deny it (spec 151). Lines are
// the facts' own statements, never ids.

/** The most facts shown, most important first. */
export const KNOWN_FACTS_MAX = 10;

/** The instruction every decision prompt carries, whether or not the villager knows any facts. */
export const GROUNDING_RULE = "Only state things you know or remember. If unsure, say so.";

/** What is added after a secret fact, by how it is guarded. */
export const SECRET_MARKS: Readonly<Record<Secrecy, string>> = {
  guarded: "(you keep this to yourself)",
  shame: "(you keep this to yourself)",
  will_lie: "(you keep this to yourself; if anyone asks, you may deny it or change the subject)",
};

/**
 * The facts `npc` believes, at most `KNOWN_FACTS_MAX`, most important first, one per line, each secret marked with
 * `SECRET_MARKS`. "" when they believe nothing, so the prompt leaves the section out. Time O(K log K) for K facts they
 * hold.
 */
export function knownFactsBlock(
  world: Pick<WorldState, "knowledge" | "facts" | "secrets">,
  npc: NpcId,
): string {
  const lines = believedFacts(world, npc)
    .slice(0, KNOWN_FACTS_MAX)
    .map(({ fact }) => {
      const secrecy = secrecyOf(world, npc, fact.id);
      return `- ${fact.statement}${secrecy === undefined ? "" : ` ${SECRET_MARKS[secrecy]}`}`;
    });
  return block("What you know", lines);
}
