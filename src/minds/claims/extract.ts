import type { BrainError } from "@brain/errors";
import type { Brain } from "@brain/types";
import type { FactId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { ok, type Result } from "@shared/result";
import { PLAYER } from "@sim/actors";
import { eventNumber, eventsAfter } from "@sim/event-log";
import type { WorldEvent } from "@sim/events";
import { applyClaims, type ClaimInput } from "@sim/knowledge/claims";
import { buildNames, type NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { castList, type Cast } from "../cast";
import { buildClaimsPrompt, CLAIMS_PROMPT_VERSION } from "../prompts/claims";
import { claimCandidates, idsOf, worthChecking } from "./candidates";
import { claimSchemaFor } from "./schema";

// Checking speech for claims (specs 147–150). After a line is said, code first asks whether it names anything a fact is
// about (`worthChecking`); only then is the model asked, at `background` priority, which candidate facts it asserts.
// The answer is a proposal: sim/knowledge/claims.ts judges each claim and decides what anyone learns.

/** What the model call is called in the call log and in mock scripts. */
export const CLAIMS_PURPOSE = "claims";

/** Room for three short claims. */
export const CLAIMS_MAX_TOKENS = 220;

type SaidEvent = Extract<WorldEvent, { type: "said" }>;

export interface ClaimsContext {
  readonly cast: Cast;
  readonly signal?: AbortSignal | undefined;
}

/**
 * The claims one `said` event makes, or null without a model call when the line names no subject of any fact (small
 * talk). Asks the brain at `background` priority with the candidate facts (`claimCandidates`); the reply's fact ids
 * can only be candidates. Does not change the world. Time O(prefilter + candidates) plus the model call.
 */
export async function extractClaims(
  world: WorldState,
  said: SaidEvent,
  brain: Brain,
  context: ClaimsContext & { readonly names?: NameLookup | undefined },
): Promise<Result<ClaimInput[] | null, BrainError>> {
  const names = context.names ?? buildNames(world, castList(context.cast));
  const speech = { speaker: said.actorId, addressee: said.toId };
  if (!worthChecking(world, said.text, names, speech)) return ok(null);
  const candidates = claimCandidates(world, said.text, said.locationId, names, speech);
  const prompt = buildClaimsPrompt({
    speakerName: names.actors[said.actorId] ?? "someone",
    line: said.text,
    fromPlayer: said.actorId === PLAYER,
    candidates,
  });
  const result = await brain.think({
    purpose: CLAIMS_PURPOSE,
    promptVersion: CLAIMS_PROMPT_VERSION,
    system: prompt.system,
    messages: prompt.messages,
    schema: claimSchemaFor(idsOf(candidates)),
    priority: "background",
    signal: context.signal,
    maxTokens: CLAIMS_MAX_TOKENS,
  });
  if (!result.ok) return result;
  return ok(
    result.value.value.claims.map((claim) => ({
      // The schema only lets through ids that were offered, and every offered id is a fact.
      factId: claim.factId as FactId | null,
      statement: claim.statement,
    })),
  );
}

export interface ClaimRunOptions extends ClaimsContext {
  /** Where failures are reported. Defaults to a `claims` logger. */
  readonly logger?: Logger | undefined;
}

/**
 * Checks every `said` event since the last run (`claimsCheckedUpTo`), oldest first, one at a time: lines that name a
 * fact's subject are sent to the model and their claims applied (`applyClaims`); small talk is skipped without a call.
 * A failed call is logged and that line is not checked again. The cursor moves past every event looked at and the
 * `claim_checked` events added. Never
 * throws because of a model failure. Time O(S * (prefilter + cost of applying)) plus one model call per line checked,
 * for S new lines.
 */
export async function runClaimChecks(
  world: WorldState,
  brain: Brain,
  options: ClaimRunOptions,
): Promise<WorldState> {
  const logger = options.logger ?? createLogger("claims");
  const events = eventsAfter(world, world.claimsCheckedUpTo);
  if (events.length === 0) return world;
  const names = buildNames(world, castList(options.cast));
  let current = world;
  for (const event of events) {
    if (event.type !== "said") continue;
    const claims = await extractClaims(current, event, brain, { ...options, names });
    if (!claims.ok) {
      logger.warn(
        `${event.id}: could not check ${event.actorId}'s claims (${claims.error.kind}): ${claims.error.message}`,
      );
      continue;
    }
    if (claims.value !== null) current = applyClaims(current, event, claims.value);
  }
  // Past the lines looked at and the claim_checked events this run added after them.
  const last = current.events.at(-1);
  return last ? { ...current, claimsCheckedUpTo: eventNumber(last.id) } : current;
}
