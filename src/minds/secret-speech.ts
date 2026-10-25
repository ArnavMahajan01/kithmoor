import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { PLAYER } from "@sim/actors";
import { believes } from "@sim/knowledge/knowledge";
import { buildNames } from "@sim/perception-text";
import type { Fact } from "@sim/knowledge/facts";
import type { WorldState } from "@sim/world";
import { npcFallback } from "@safety/npc-output";
import { castList, profileOf, type Cast } from "./cast";
import { mentionedSubjects } from "./claims/candidates";
import { lineSupportsFact, nameWords } from "./claims/support";

/** A direct, earned player question may unlock a confession; ordinary NPC speech cannot. */
export function confessionEarned(
  world: WorldState,
  npc: NpcId,
  fact: Fact,
  cast: Cast,
  question?: string,
): boolean {
  if (
    world.time.day < 3 ||
    !question?.includes("?") ||
    (world.relationships[npc]?.[PLAYER]?.trust ?? 0) < 0
  )
    return false;
  const evidence = (world.mystery?.solution.requiredFactIds ?? []).filter(
    (id) => world.secrets[npc]?.[id] === undefined && believes(world, PLAYER, id),
  );
  if (evidence.length < 2) return false;
  const named = new Set(
    mentionedSubjects(world, question, buildNames(world, castList(cast)), {
      speaker: PLAYER,
      addressee: npc,
    }),
  );
  return fact.subjects.some((subject) => subject !== npc && named.has(subject));
}

/** Code guard for lexical assertions of a will_lie secret. No claim of semantic/paraphrase completeness. Pure. */
export function guardSecretSpeech(
  world: WorldState,
  npc: NpcId,
  text: string,
  cast: Cast,
  question?: string,
): string {
  const secrets = sortedKeys(world.secrets[npc] ?? {}).filter(
    (id) => world.secrets[npc]?.[id] === "will_lie",
  );
  if (secrets.length === 0) return text;
  const names = buildNames(world, castList(cast)),
    context = { names, nameWordSet: nameWords(world, names), speech: { speaker: npc } };
  for (const id of secrets) {
    const fact = world.facts[id];
    if (
      fact &&
      lineSupportsFact(world, text, fact, context) &&
      !confessionEarned(world, npc, fact, cast, question)
    )
      return npcFallback(profileOf(cast, npc));
  }
  return text;
}
