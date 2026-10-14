import { z } from "zod";
import type { FactId, NpcId } from "@shared/ids";
import type { WorldState } from "../world";

// Facts a villager wants to hide (spec 143), and how far they will go to hide them. Disclosure is up to the villager's
// mind: the decision prompt marks secrets (minds/prompts/blocks/known-facts.ts), and claim checking catches any lie.

/**
 * - `guarded`: they keep it to themselves but will not lie about it;
 * - `will_lie`: they may deny it or change the subject when asked;
 * - `shame`: they keep it to themselves because it embarrasses them.
 */
export const SECRECY_LEVELS = ["guarded", "will_lie", "shame"] as const;
export const SecrecySchema = z.enum(SECRECY_LEVELS);
export type Secrecy = z.infer<typeof SecrecySchema>;

/** One villager's secrets: fact id → how they guard it. */
export type SecretsOf = Readonly<Partial<Record<FactId, Secrecy>>>;

/** Every villager's secrets, by villager id. */
export type Secrets = Readonly<Partial<Record<NpcId, SecretsOf>>>;

/**
 * Returns a new world where `fact` is a secret of `npc`, guarded as `secrecy` (replacing any earlier level). Throws if
 * the villager or fact does not exist, which is a bug in the caller. O(N + S) for N villagers with secrets and S
 * secrets of this villager.
 */
export function addSecret(
  world: WorldState,
  npc: NpcId,
  fact: FactId,
  secrecy: Secrecy,
): WorldState {
  if (!world.npcs[npc]) throw new RangeError(`Unknown villager ${npc}`);
  if (!world.facts[fact]) throw new RangeError(`Unknown fact ${fact}`);
  return {
    ...world,
    secrets: { ...world.secrets, [npc]: { ...world.secrets[npc], [fact]: secrecy } },
  };
}

/** How `npc` guards `fact`, or undefined if it is not their secret. O(1). */
export function secrecyOf(
  world: Pick<WorldState, "secrets">,
  npc: NpcId,
  fact: FactId,
): Secrecy | undefined {
  return world.secrets[npc]?.[fact];
}

/** True if `fact` is something `npc` wants to hide. O(1). */
export function isSecretFor(world: Pick<WorldState, "secrets">, npc: NpcId, fact: FactId): boolean {
  return secrecyOf(world, npc, fact) !== undefined;
}
