import type { BrainError } from "@brain/errors";
import type { Brain } from "@brain/types";
import type { FactId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { ok, type Result } from "@shared/result";
import { PLAYER } from "@sim/actors";
import { eventNumber, eventsAfter } from "@sim/event-log";
import type { WorldEvent } from "@sim/events";
import { applyClaims, type ClaimInput } from "@sim/knowledge/claims";
import { factOf } from "@sim/knowledge/registry";
import { buildNames, type NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { castList, type Cast } from "../cast";
import { onPrivateWorld, type WorldRef } from "../world-ref";
import { buildClaimsPrompt, CLAIMS_PROMPT_VERSION } from "../prompts/claims";
import { claimCandidates, idsOf, worthChecking } from "./candidates";
import { claimSchemaFor } from "./schema";
import { assertedText, lineSupportsFact, nameWords } from "./support";

// Checking speech for claims (specs 147–150). After a line is said, code first drops its questions and asks whether
// the rest names anything a fact is about (`worthChecking`); only then is the model asked, at `background` priority,
// which candidate facts it asserts. A match stands only if the line's own words carry it (`lineSupportsFact`, found by
// the phase 0 gate); the rest are dropped. The answer is a proposal: sim/knowledge/claims.ts judges each claim and
// decides what anyone learns.

/** What the model call is called in the call log and in mock scripts. */
export const CLAIMS_PURPOSE = "claims";

/** Room for three short claims. */
export const CLAIMS_MAX_TOKENS = 220;

type SaidEvent = Extract<WorldEvent, { type: "said" }>;

export interface ClaimsContext {
  readonly cast: Cast;
  readonly signal?: AbortSignal | undefined;
  /** Where dropped matches are reported (debug). Defaults to a `claims` logger. */
  readonly logger?: Logger | undefined;
}

/**
 * The claims one `said` event makes, or null without a model call when the line is only questions or, without them,
 * names no subject of any fact (small talk). Asks the brain at `background` priority with the candidate facts
 * (`claimCandidates`); the reply's fact ids can only be candidates, and a matched fact the line's own words don't carry
 * (`lineSupportsFact`) is dropped. Does not change the world. Time O(prefilter + candidates * support check) plus the
 * model call.
 */
export async function extractClaims(
  world: WorldState,
  said: SaidEvent,
  brain: Brain,
  context: ClaimsContext & { readonly names?: NameLookup | undefined },
): Promise<Result<ClaimInput[] | null, BrainError>> {
  const names = context.names ?? buildNames(world, castList(context.cast));
  const speech = { speaker: said.actorId, addressee: said.toId };
  const asserted = assertedText(said.text);
  if (asserted === "" || !worthChecking(world, asserted, names, speech)) return ok(null);
  const candidates = claimCandidates(world, asserted, said.locationId, names, speech);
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
  const support = { names, nameWordSet: nameWords(world, names), speech };
  const claims: ClaimInput[] = [];
  for (const claim of result.value.value.claims) {
    // The schema only lets through ids that were offered, and every offered id is a fact.
    const fact = claim.factId === null ? undefined : factOf(world, claim.factId as FactId);
    if (fact && !lineSupportsFact(world, said.text, fact, support)) {
      (context.logger ?? createLogger("claims")).debug(
        `${said.id}: dropped ${fact.id}, the line doesn't say it: ${JSON.stringify(said.text)}`,
      );
      continue;
    }
    claims.push({ factId: fact?.id ?? null, statement: claim.statement });
  }
  return ok(claims);
}

export type ClaimRunOptions = ClaimsContext;

/**
 * Checks every `said` event since the last run (`claimsCheckedUpTo`), oldest first, one at a time: lines that state
 * something about a fact's subject are sent to the model and their claims applied (`applyClaims`); small talk and
 * questions are skipped without a call.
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
  return onPrivateWorld(world, (ref) => runClaimChecksOn(ref, brain, options));
}

/**
 * `runClaimChecks` on the live world (spec 201). Each event is claimed (the cursor moved to it) before its call goes
 * out, so a second run started meanwhile, such as the one after the player's reply, skips it instead of checking it
 * twice. At the end the cursor moves past the events this run added, but stops before any `said` line it never looked
 * at, such as one a tick added during a call. On a world nobody else changes, that is the last event, as before.
 * Same cost as `runClaimChecks`.
 */
export async function runClaimChecksOn(
  ref: WorldRef,
  brain: Brain,
  options: ClaimRunOptions,
): Promise<void> {
  const logger = options.logger ?? createLogger("claims");
  const start = ref.get();
  const events = eventsAfter(start, start.claimsCheckedUpTo);
  if (events.length === 0) return;
  const names = buildNames(start, castList(options.cast));
  let lookedAt = start.claimsCheckedUpTo;
  for (const event of events) {
    const number = eventNumber(event.id);
    if (ref.get().claimsCheckedUpTo >= number) continue;
    ref.set({ ...ref.get(), claimsCheckedUpTo: number });
    lookedAt = number;
    if (event.type !== "said") continue;
    const claims = await extractClaims(ref.get(), event, brain, { ...options, names });
    if (!claims.ok) {
      if (claims.error.kind === "deferred") {
        ref.set({
          ...ref.get(),
          claimsCheckedUpTo: Math.min(ref.get().claimsCheckedUpTo, number - 1),
        });
        return;
      }
      logger.warn(
        `${event.id}: could not check ${event.actorId}'s claims (${claims.error.kind}): ${claims.error.message}`,
      );
      continue;
    }
    if (claims.value !== null) ref.set(applyClaims(ref.get(), event, claims.value));
  }
  // Past the lines looked at and what came after them, up to the first line nobody has looked at yet.
  const world = ref.get();
  let cursor = Math.max(world.claimsCheckedUpTo, lookedAt);
  for (const event of eventsAfter(world, cursor)) {
    if (event.type === "said") break;
    cursor = eventNumber(event.id);
  }
  ref.set({ ...world, claimsCheckedUpTo: cursor });
}
