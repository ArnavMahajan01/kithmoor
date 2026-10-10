import { err, ok } from "@shared/result";
import { createAdapterBrain, type AdapterOptions, type Completer } from "../adapter-base";
import { brainError, type BrainError } from "../errors";
import { estimateTokens } from "../tokens";
import type { Brain, ChatMessage } from "../types";

// A brain for tests and offline runs: no network, fully scripted. It goes through the same adapter base as a real
// brain, so its replies are checked against the request's schema and invalid ones trigger the one retry.
//
// Script a purpose with a queue of replies. Each model call for that purpose takes the next reply:
//   createMockBrain({ decision: [{ intent: "go home" }, { intent: "sleep" }] })
// A reply is normally an object, sent as JSON. For bad output, use `mockRaw("not json")`; to simulate a failure,
// use `mockFailure(error)`. A bad reply followed by a good one shows the retry working.

const RAW = Symbol("mock-raw");
const FAILURE = Symbol("mock-failure");

interface MockRaw {
  readonly [RAW]: string;
}
interface MockFailure {
  readonly [FAILURE]: BrainError;
}

/** A reply that is sent exactly as written, for testing invalid JSON, code fences, and chatter. */
export function mockRaw(text: string): MockRaw {
  return { [RAW]: text };
}

/** A reply that fails the call with this error (for example a timeout). */
export function mockFailure(error: BrainError): MockFailure {
  return { [FAILURE]: error };
}

function isMockRaw(reply: unknown): reply is MockRaw {
  return typeof reply === "object" && reply !== null && RAW in reply;
}

function isMockFailure(reply: unknown): reply is MockFailure {
  return typeof reply === "object" && reply !== null && FAILURE in reply;
}

/** purpose → replies, used in order. */
export type MockScript = Readonly<Record<string, readonly unknown[]>>;

export interface MockCallInfo {
  readonly purpose: string;
  readonly messages: readonly ChatMessage[];
}

/** Returns the reply for a call, or `undefined` when it has none. */
export type MockHandler = (call: MockCallInfo) => unknown;

export interface MockBrain extends Brain {
  /** Every model call made, in order. A retry is a second entry. */
  readonly calls: readonly MockCallInfo[];
  /** How many scripted replies are left for a purpose (always 0 for a handler). */
  remaining(purpose: string): number;
}

export const MOCK_MODEL = "mock";

/** Time O(1) per call plus the adapter base's checking; space O(script + calls made). */
export function createMockBrain(
  source: MockScript | MockHandler,
  options: AdapterOptions = {},
): MockBrain {
  const queues = new Map<string, unknown[]>();
  if (typeof source !== "function") {
    for (const [purpose, replies] of Object.entries(source)) queues.set(purpose, [...replies]);
  }
  const calls: MockCallInfo[] = [];

  const complete: Completer = (call) => {
    const info: MockCallInfo = { purpose: call.purpose, messages: call.messages };
    calls.push(info);

    const reply: unknown =
      typeof source === "function" ? source(info) : queues.get(call.purpose)?.shift();
    if (reply === undefined) {
      return Promise.resolve(
        err(brainError("config", `the mock brain has no reply left for "${call.purpose}"`)),
      );
    }
    if (isMockFailure(reply)) return Promise.resolve(err(reply[FAILURE]));

    const text = isMockRaw(reply) ? reply[RAW] : JSON.stringify(reply);
    return Promise.resolve(
      ok({
        text,
        tokens: {
          prompt: call.messages.reduce((sum, message) => sum + estimateTokens(message.content), 0),
          completion: estimateTokens(text),
        },
        model: MOCK_MODEL,
      }),
    );
  };

  const brain = createAdapterBrain(complete, options);
  return {
    think: (request) => brain.think(request),
    calls,
    remaining: (purpose) => queues.get(purpose)?.length ?? 0,
  };
}
