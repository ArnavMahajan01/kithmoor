import type { FactId, RumorId } from "@shared/ids";
import type { ActorId } from "../actors";
import { clipText } from "../actions/common";
import { appendEvent } from "../event-log";
import type { WorldEvent } from "../events";
import type { WorldState } from "../world";
import { RUMOR_CATEGORIES, type ClaimCategory, type RumorCategory } from "./claim-category";
import { FACT_STATEMENT_MAX_CHARS } from "./facts";
import { believes, knows } from "./knowledge";
import { recordLie } from "./lies";
import { spreadRumor } from "./rumors";
import { listenersAt, transferFact } from "./transfer";

// Checking what was said against what the speaker holds (spec 148), and what follows (149–152). The minds layer maps a
// line of speech to facts (minds/claims); this code decides whether the speaker was allowed to say each one, and only
// then does anything change: valid claims teach listeners the fact, lies are logged, and everything else becomes a
// rumor. Each checked claim leaves a `claim_checked` event (the transcript line) and is counted in `claimCounts`.

/** One thing a line of speech asserted: a fact it matches, or null with the statement in words. */
export interface ClaimInput {
  readonly factId: FactId | null;
  readonly statement: string;
}

/**
 * What a claim by `speaker` is (spec 148), in this order:
 * 1. no fact, or a fact the world does not have → `unverified`;
 * 2. a false fact while the speaker believes a truth it contradicts → `lie`;
 * 3. a fact the speaker holds → `valid`;
 * 4. a true fact they do not hold → `hallucinated`;
 * 5. a false fact they do not hold and know no better about → `mistaken`.
 * O(C) for C facts the claimed fact contradicts.
 */
export function judgeClaim(
  world: Pick<WorldState, "facts" | "knowledge">,
  speaker: ActorId,
  factId: FactId | null,
): ClaimCategory {
  const fact = factId === null ? undefined : world.facts[factId];
  if (!fact) return "unverified";
  if (!fact.truth && (fact.contradicts ?? []).some((truth) => believes(world, speaker, truth))) {
    return "lie";
  }
  if (knows(world, speaker, fact.id)) return "valid";
  return fact.truth ? "hallucinated" : "mistaken";
}

const RUMOR_SET: ReadonlySet<ClaimCategory> = new Set(RUMOR_CATEGORIES);

function isRumorCategory(category: ClaimCategory): category is RumorCategory {
  return RUMOR_SET.has(category);
}

type SaidEvent = Extract<WorldEvent, { type: "said" }>;

/**
 * Applies the claims found in one `said` event, in order. For each claim:
 * - it is judged (`judgeClaim`); a fact claimed twice in the same line counts once;
 * - `valid`: everyone listening learns the fact from the speaker (`transferFact`);
 * - `lie`: a lie is recorded for every listener (`recordLie`);
 * - anything else starts or extends a rumor heard by the listeners (`spreadRumor`), and nobody learns anything;
 * - a `claim_checked` event is emitted now, at the place it was said, and `claimCounts` goes up by one.
 * Listeners are the villagers at the place when this runs (`listenersAt`). Pure.
 * Time O(C * (L * cost of learning + R + X)) for C claims, L listeners, R rumors and X lies.
 */
export function applyClaims(
  world: WorldState,
  said: SaidEvent,
  claims: readonly ClaimInput[],
): WorldState {
  const speaker = said.actorId;
  const listeners = listenersAt(world, said.locationId, speaker);
  const seen = new Set<FactId>();
  let next = world;
  for (const claim of claims) {
    if (claim.factId !== null) {
      if (seen.has(claim.factId)) continue;
      seen.add(claim.factId);
    }
    const category = judgeClaim(next, speaker, claim.factId);
    const factId = claim.factId !== null && next.facts[claim.factId] ? claim.factId : null;
    let rumorId: RumorId | null = null;
    if (category === "valid" && factId !== null) {
      next = transferFact(next, factId, speaker, listeners);
    } else if (category === "lie" && factId !== null) {
      next = recordLie(next, speaker, factId, listeners, said.id);
    } else if (isRumorCategory(category)) {
      const spread = spreadRumor(next, {
        speaker,
        statement: claim.statement,
        factId,
        category,
        listeners,
      });
      next = spread.world;
      rumorId = spread.rumorId;
    }
    next = appendEvent(
      { ...next, claimCounts: { ...next.claimCounts, [category]: next.claimCounts[category] + 1 } },
      {
        type: "claim_checked",
        time: next.time,
        actorId: speaker,
        locationId: said.locationId,
        saidEventId: said.id,
        category,
        factId,
        rumorId,
        statement: clipText(claim.statement, FACT_STATEMENT_MAX_CHARS),
      },
    );
  }
  return next;
}
