import type { ChatMessage } from "@brain/types";
import type { Fact } from "@sim/knowledge/facts";
import { block, joinBlocks, quotePlayerText } from "./helpers";

// The prompt that maps one line of speech to the facts it asserts (spec 147). The model only matches: it never
// decides whether the speaker was allowed to say it (code does that, sim/knowledge/claims.ts) and never sees which facts
// are true. Change the wording and bump the version (the `prompt-change` skill).

export const CLAIMS_PROMPT_VERSION = "claims@2";

export interface ClaimsPromptContext {
  /** The speaker's display name. */
  readonly speakerName: string;
  /** The words spoken. */
  readonly line: string;
  /** True when the player typed the line: it is then quoted with the player-text guard. */
  readonly fromPlayer: boolean;
  /** The facts the line may match, at most `MAX_CANDIDATES` (minds/claims/candidates.ts). */
  readonly candidates: readonly Fact[];
}

export interface ClaimsPrompt {
  readonly system: string;
  readonly messages: readonly ChatMessage[];
}

const SYSTEM = joinBlocks([
  "You read one line said by someone in a small village and list the claims it makes about what happened or what is so.",
  block("Rules", [
    "A claim is a statement about the world: who did what, where something is, what someone owns or owes.",
    "Greetings, feelings, questions, plans, and opinions are not claims. A question is never a claim, even about a fact.",
    "Give a candidate fact's id only if the line itself says what that fact says. Naming the same people or things is not enough.",
    "A line that denies a fact does not state it: give the id of a candidate that says the denial, or null.",
    "If no candidate says the same, give null and write the claim in your own short sentence.",
    "Do not judge whether the claim is true.",
  ]),
  block("Examples (candidate fact:a: Ann broke the cart.)", [
    '"Did Ann break the cart?" → {"claims": []}',
    '"Ann broke the cart, I saw her." → {"claims": [{"factId": "fact:a", "statement": "Ann broke the cart.", "confidence": 0.9}]}',
    '"Ann would never break the cart." → {"claims": [{"factId": null, "statement": "Ann did not break the cart.", "confidence": 0.7}]}',
  ]),
  block("How to reply", [
    'Reply with one JSON object and nothing else: {"claims": [{"factId": "<id or null>", "statement": "<claim>", "confidence": <0 to 1>}]}',
    'At most 3 claims. If the line makes no claims, reply {"claims": []}.',
  ]),
]);

/**
 * Builds the claim-extraction prompt: who spoke, the line (as a JSON string, or player-quoted for the player), and the
 * candidate facts as `id: statement`. Pure. Time O(size of the prompt).
 */
export function buildClaimsPrompt(context: ClaimsPromptContext): ClaimsPrompt {
  const line = context.fromPlayer ? quotePlayerText(context.line) : JSON.stringify(context.line);
  const candidates = context.candidates.map((fact) => `- ${fact.id}: ${fact.statement}`);
  const user = joinBlocks([
    block("Who spoke", [context.speakerName]),
    block("What they said", [line]),
    block("Candidate facts", candidates.length > 0 ? candidates : ["(none)"]),
    "Which claims does the line make?",
  ]);
  return { system: SYSTEM, messages: [{ role: "user", content: user }] };
}
