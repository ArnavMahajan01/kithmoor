// The guide map's "lab": a small village that runs on the real simulation and the real minds, with a scripted brain
// in place of a language model. Every button on the visual page calls one function here. Each takes a lab and returns
// a new one (the world itself is never changed in place), with a short note saying what happened, so the page only
// has to draw what it gets back.

import { createMockBrain, mockRaw, type MockCallInfo } from "@brain/adapters/mock";
import { createMockEmbedder } from "@brain/embeddings/mock";
import { cosineSimilarity } from "@brain/embeddings/similarity";
import { createQueuedBrain } from "@brain/queue";
import type { Brain, Priority, ThinkRequest } from "@brain/types";
import { STARTER_NPCS } from "@content/npcs";
import { castList, createCast } from "@minds/cast";
import { CLAIMS_PURPOSE, runClaimChecks } from "@minds/claims/extract";
import { replyToPlayer } from "@minds/conversation/player";
import { REPLY_PURPOSE, TURN_PURPOSE, runConversationStep } from "@minds/conversation/turns";
import { DECISION_PURPOSE } from "@minds/decide/decide";
import { runMindStep } from "@minds/mind-loop";
import { REFEREE_PURPOSE } from "@minds/referee/referee";
import { REFLECTION_PURPOSES, runReflections } from "@minds/reflection/reflect";
import type { LocationId, NpcId } from "@shared/ids";
import { PLAYER, type ActorId } from "@sim/actors";
import { performAction } from "@sim/actions/executor";
import { placeActor } from "@sim/actions/test-support";
import type { Action } from "@sim/actions/types";
import { advanceTime, toTotalMinutes } from "@sim/clock";
import { activeConversationOf } from "@sim/conversation/session";
import {
  LANTERN_AT_MIDNIGHT,
  MARA_ARGUED_AGENT,
  MARA_TOOK_RELIC,
  STOLEN_RELIC,
} from "@content/mysteries/stolen-relic";
import { abandonMystery } from "@sim/mystery/ending";
import { applyMysterySeed } from "@sim/mystery/apply";
import { recordObservations } from "@sim/memory/observe";
import { buildNames, type NameLookup } from "@sim/perception-text";
import { applyPlayerCommand, playerSay } from "@sim/player/commands";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { z } from "zod";
import { createStarterWorld } from "../shared/starter-world";

export const cast = createCast(STARTER_NPCS);
export const VILLAGERS = castList(cast).map((p) => p.id);
const NAME_OF = new Map(castList(cast).map((p) => [p.id as ActorId, p.name]));
const idNamed = (name: string) => castList(cast).find((p) => p.name === name)?.id;

/** One question the brain was asked, and what came back. */
export interface LabCall {
  readonly purpose: string;
  readonly priority: Priority;
  readonly who: string;
  readonly system: string;
  readonly user: string;
  /** What the (scripted) model replied, each try in order: a second one means the first was rejected and retried. */
  readonly replies: readonly string[];
  readonly ok: boolean;
  /** The checked value as JSON, or the error. */
  readonly result: string;
}

export interface Lab {
  readonly world: WorldState;
  readonly calls: readonly LabCall[];
  /** What the last button did, in a sentence or two. */
  readonly note: string;
  /** The actor whose details are shown. */
  readonly selected: ActorId;
}

export const SEED = 42;

/**
 * A new lab: the starter village with the stolen relic mystery applied (phase 11): Mara took the relic and hid it
 * under the well, Tom saw a lantern there, Elda knows Mara argued with the bishop's agent. Everyone starts at home at
 * 06:00 on day 1. (Guides from before phase 11 just don't show the mystery's panels.)
 */
export function createLab(): Lab {
  const world = applyMysterySeed(createStarterWorld(SEED), STOLEN_RELIC);
  return {
    world,
    calls: [],
    note: "A fresh village at 06:00. Everyone is at home.",
    selected: npc("npc:mara"),
  };
}

function npc(id: string): NpcId {
  const found = VILLAGERS.find((v) => v === id);
  if (!found) throw new Error(`no villager ${id}`);
  return found;
}

export function namesOf(lab: Lab): NameLookup {
  return buildNames(lab.world, castList(cast));
}

const observe = (world: WorldState) => recordObservations(world, buildNames(world, castList(cast)));

// --- the scripted brain ----------------------------------------------------------------------------------------------

/** The villager a prompt is for, from its first line ("You are Mara, …"). */
function whoIn(text: string): string {
  return /You are (\w+)/.exec(text)?.[1] ?? "";
}

type Script = (purpose: string, who: string, text: string, call: MockCallInfo) => unknown;

/**
 * A brain that answers from `script` and writes every question and answer into the lab's call list, the way the
 * real call log does. Every reply still goes through the brain's own checking and its one retry.
 */
function scriptedBrain(script: Script): { brain: Brain; calls: LabCall[] } {
  const raw = new Map<string, string[]>();
  const mock = createMockBrain((call) => {
    const text = call.messages.map((m) => m.content).join("\n");
    const who = whoIn(text);
    const reply = script(call.purpose, who, text, call);
    const key = `${call.purpose}|${who}`;
    raw.set(key, [...(raw.get(key) ?? []), reply === undefined ? "(no reply)" : rawText(reply)]);
    return reply;
  });
  const calls: LabCall[] = [];
  const brain: Brain = {
    async think<T>(request: ThinkRequest<T>) {
      const who = whoIn(request.system);
      const key = `${request.purpose}|${who}`;
      const result = await mock.think(request);
      const replies = raw.get(key) ?? [];
      raw.delete(key);
      calls.push({
        purpose: request.purpose,
        priority: request.priority ?? "far",
        who,
        system: request.system,
        user: request.messages.map((m) => m.content).join("\n\n"),
        replies,
        ok: result.ok,
        result: result.ok
          ? JSON.stringify(result.value.value, null, 2)
          : `${result.error.kind}: ${result.error.message}`,
      });
      return result;
    },
  };
  return { brain, calls };
}

/** The text a scripted reply is sent as (mockRaw replies are sent exactly; everything else as JSON). */
function rawText(reply: unknown): string {
  if (typeof reply === "object" && reply !== null) {
    const symbols = Object.getOwnPropertySymbols(reply);
    const first = symbols[0];
    if (first) return String((reply as Record<symbol, unknown>)[first]);
  }
  return JSON.stringify(reply);
}

/** Everyday decisions, taken in turn by each villager (so the same clicks always give the same village). */
const DECISIONS = [
  {
    thought: "I should see who is about on the square.",
    intent: "go to the square",
    say: null,
    plan: [{ type: "move_to", place: "the square" }],
  },
  {
    thought: "A quiet moment, then.",
    intent: "look around",
    say: "Good morning.",
    plan: [{ type: "wait", minutes: 15, activity: "looking around" }],
  },
  {
    thought: "I could use some rope.",
    intent: "fetch the rope",
    say: null,
    plan: [{ type: "pick_up", object: "rope" }],
  },
  {
    thought: "I'd better get back.",
    intent: "go home",
    say: null,
    plan: [{ type: "move_to", place: "home" }],
  },
];

const ODD_IDEA = {
  thought: "Perhaps something was dropped in the river.",
  intent: "search the river bed",
  say: null,
  plan: [{ type: "use", object: "rope", on: "the river bed" }],
};

function decisionFor(world: WorldState, who: string): unknown {
  const id = idNamed(who);
  const thoughts = world.events.filter((e) => e.type === "thought" && e.actorId === id).length;
  return DECISIONS[thoughts % DECISIONS.length];
}

const CLAIM_WORDS: [RegExp, string][] = [
  [/never touched/i, "fact:mara-never-touched"],
  [/tom took/i, "fact:tom-took-relic"],
  [/took the relic/i, "fact:mara-took-relic"],
  [/lantern/i, "fact:lantern-at-well"],
  [/argued/i, "fact:mara-argued-agent"],
  [/key/i, "fact:key-on-maras-belt"],
  [/\bowe/i, "fact:tom-owes-miller"],
];

/** Claim matching: names the fact whose keyword is in the line, if that fact was offered. */
function claimsFor(text: string): unknown {
  const said = /## What they said\n(.*)/.exec(text)?.[1] ?? "";
  if (said.includes("player_text")) return { claims: [] };
  for (const [words, factId] of CLAIM_WORDS) {
    if (words.test(said) && text.includes(factId)) {
      return {
        claims: [
          { factId, statement: said.replace(/^.*?"|"$/g, "").slice(0, 200), confidence: 0.8 },
        ],
      };
    }
  }
  return { claims: [] };
}

const TURN_LINES: Record<string, string[]> = {
  Mara: [
    "Morning, Tom. The water's cold today.",
    "Tom, did you see anyone about last night?",
    "I should get back to the chapel.",
  ],
  Tom: [
    "Not today. I owe the miller money and he wants it by Sunday.",
    "Only a lantern by the old well at midnight. Couldn't see who.",
    "Good day, then.",
  ],
  Elda: ["You two are up early.", "Tell me more over a drink.", "Back to work for me."],
};

function everyday(world: WorldState): Script {
  return (purpose, who, text) => {
    if (purpose === DECISION_PURPOSE) return decisionFor(world, who);
    if (purpose === CLAIMS_PURPOSE) return claimsFor(text);
    if (purpose === TURN_PURPOSE) {
      const lines = TURN_LINES[who] ?? ["Well then."];
      const said = world.events.filter(
        (e) => e.type === "said" && NAME_OF.get(e.actorId) === who,
      ).length;
      const line = lines[said % lines.length] ?? "Well then.";
      return {
        say: line,
        endConversation: said % lines.length === lines.length - 1,
        thought: "Good to talk.",
      };
    }
    return undefined;
  };
}

// --- buttons -----------------------------------------------------------------------------------------------------

export function select(lab: Lab, actor: ActorId): Lab {
  return { ...lab, selected: actor };
}

/** Moves time forward (`tick`), then everything seen becomes memories. */
export function advance(lab: Lab, minutes: number): Lab {
  const world = observe(tick(lab.world, minutes));
  return {
    ...lab,
    world,
    note: `Time moved on ${minutes} minutes. Anything that finished, finished.`,
  };
}

/** Any of the seven actions for any actor, through the one front door (`performAction`). */
export function act(lab: Lab, actor: ActorId, action: Action): Lab {
  const outcome = performAction(lab.world, actor, action);
  const names = namesOf(lab);
  const who = actor === PLAYER ? "You" : (names.actors[actor] ?? actor);
  const note = outcome.rejection
    ? `✗ Refused: ${outcome.rejection.message}`
    : `✓ ${who}: ${action.type.replace("_", " ")} worked. ${outcome.events.length} event(s) added.`;
  return { ...lab, world: observe(outcome.world), note };
}

/** A dev shortcut: puts everyone at one place, so speech and conversations have listeners. Not a game action. */
export function gather(lab: Lab, place: LocationId): Lab {
  let world = lab.world;
  const everyone: ActorId[] = [...VILLAGERS, PLAYER];
  for (const id of everyone) {
    const actor = id === PLAYER ? world.player : world.npcs[id];
    if (actor && actor.busyUntil === null) world = placeActor(world, id, place);
  }
  return {
    ...lab,
    world,
    note: "Dev shortcut: everyone who wasn't busy is now here (no walking, no events).",
  };
}

/** One round of the mind loop with everyday scripted decisions: everyone due thinks. */
export async function thinkAll(lab: Lab): Promise<Lab> {
  const { brain, calls } = scriptedBrain(everyday(lab.world));
  const world = await runMindStep(lab.world, brain, { cast });
  const note = calls.length
    ? `${calls.length} villager(s) were due and thought. Their plans were checked and set.`
    : "Nobody was due to think yet (they are busy, or not due). Move time on and try again.";
  return { ...lab, world, calls: [...lab.calls, ...calls], note };
}

/** A round of thinking where the model's replies are broken twice, so the brain gives up and the fallback is used. */
export async function thinkBroken(lab: Lab): Promise<Lab> {
  const { brain, calls } = scriptedBrain((purpose) =>
    purpose === DECISION_PURPOSE ? mockRaw("Sure! I think I'll go fishing today.") : undefined,
  );
  const world = await runMindStep(lab.world, brain, { cast });
  return {
    ...lab,
    world,
    calls: [...lab.calls, ...calls],
    note: calls.length
      ? "The model answered in plain words twice, so its replies were rejected. The fallback took over: the world carried on."
      : "Nobody was due to think. Move time on first.",
  };
}

/** A round where each due villager proposes something the rules can't settle, so the referee is asked. */
export async function thinkOdd(lab: Lab): Promise<Lab> {
  const { brain, calls } = scriptedBrain((purpose, who) => {
    if (purpose === DECISION_PURPOSE) return ODD_IDEA;
    if (purpose === REFEREE_PURPOSE)
      return {
        possible: true,
        reason: "Wading in the shallows is easy enough.",
        steps: [{ type: "wait", minutes: 10, activity: "wading in the river" }],
        propertyChanges: [],
        narration: `${who} wades into the shallows and feels along the river bed.`,
      };
    return undefined;
  });
  const world = await runMindStep(lab.world, brain, { cast });
  return {
    ...lab,
    world,
    calls: [...lab.calls, ...calls],
    note: calls.length
      ? 'The plan named something the code doesn\'t know ("the river bed"), so the referee was asked. Its steps were checked before they were added.'
      : "Nobody was due to think. Move time on first.",
  };
}

/** Skips to 23:00 (needs and actions finish on the way), then runs the night's reflections. */
export async function night(lab: Lab): Promise<Lab> {
  const now = toTotalMinutes(lab.world.time) % (24 * 60);
  const wait = now < 23 * 60 ? 23 * 60 - now : 0;
  const late = observe(tick(lab.world, wait));
  const { brain, calls } = scriptedBrain((purpose, who) => {
    if (purpose === REFLECTION_PURPOSES.questions)
      return { questions: [`What did I notice today, as ${who}?`] };
    if (purpose === REFLECTION_PURPOSES.insights)
      return {
        insights: [{ text: "The village was busier than usual today.", about: [] }],
        relationshipChanges: [],
      };
    if (purpose === REFLECTION_PURPOSES.planDay)
      return {
        goals: ["Start early tomorrow", "Find out what the newcomer wants"],
        opinionOfPlayer: "The newcomer seems curious about everyone.",
      };
    return undefined;
  });
  const world = await runReflections(late, brain, { cast });
  return {
    ...lab,
    world,
    calls: [...lab.calls, ...calls],
    note: `It is 23:00. ${calls.length} reflection call(s): questions, insights, and tomorrow's goals for each villager.`,
  };
}

/** Says a line, then runs the background claim check on it (prefilter, claim call, judging). */
export async function sayAndCheck(lab: Lab, speaker: ActorId, text: string): Promise<Lab> {
  const outcome = performAction(lab.world, speaker, { type: "say", text });
  if (outcome.rejection) return { ...lab, note: `✗ Refused: ${outcome.rejection.message}` };
  const before = outcome.world.claimCounts;
  const { brain, calls } = scriptedBrain(everyday(outcome.world));
  const world = observe(await runClaimChecks(outcome.world, brain, { cast }));
  const judged = (["valid", "hallucinated", "lie", "mistaken", "unverified"] as const)
    .filter((k) => world.claimCounts[k] > before[k])
    .join(", ");
  return {
    ...lab,
    world,
    calls: [...lab.calls, ...calls],
    note: calls.length
      ? `The line named something a fact is about, so it was checked: ${judged || "no claims found"}.`
      : "The line names nothing any fact is about, so no claim call was made (small talk is free).",
  };
}

/** One villager speaks to another, which starts a conversation if the other is free. */
export function startTalk(lab: Lab, from: NpcId, to: NpcId): Lab {
  const names = namesOf(lab);
  const next = act(lab, from, { type: "say", text: `Morning, ${names.actors[to] ?? ""}.`, to });
  const started = activeConversationOf(next.world, to) !== undefined;
  return {
    ...next,
    note: started
      ? `${next.note} A conversation started.`
      : `${next.note} No conversation: they weren't free, or they talked recently.`,
  };
}

/** One game minute of every conversation: the next speaker's turn, then claim checks on the new lines. */
export async function nextTurn(lab: Lab): Promise<Lab> {
  const ticked = tick(lab.world, 1);
  const { brain, calls } = scriptedBrain(everyday(ticked));
  const world = observe(await runConversationStep(ticked, brain, { cast }));
  return {
    ...lab,
    world,
    calls: [...lab.calls, ...calls],
    note: calls.length ? "A turn was taken." : "No conversation had a turn due.",
  };
}

/** The player's command (walk, talk, …) through the same front door as anyone. */
export function playerCommand(lab: Lab, command: Parameters<typeof applyPlayerCommand>[1]): Lab {
  const outcome = applyPlayerCommand(lab.world, command);
  return {
    ...lab,
    world: observe(outcome.world),
    note: outcome.rejection
      ? `✗ Refused: ${outcome.rejection.message}`
      : `✓ ${command.type} worked.`,
  };
}

/** The player says a line in their conversation, and the villager answers at player priority. */
export async function playerLine(lab: Lab, text: string): Promise<Lab> {
  const conversation = activeConversationOf(lab.world, PLAYER);
  if (!conversation) return { ...lab, note: "You aren't talking to anyone. Use Talk first." };
  const said = playerSay(lab.world, conversation.id, text);
  if (!said.ok) return { ...lab, note: `✗ ${said.error.message}` };
  const villager = conversation.participants.find((p) => p !== PLAYER);
  const holds = (fact: string) =>
    villager !== undefined && said.value.world.knowledge[villager]?.[fact as never] !== undefined;
  const culprit = holds(MARA_TOOK_RELIC);
  const { brain, calls } = scriptedBrain((purpose, _who, prompt) => {
    if (purpose === REPLY_PURPOSE) {
      if (/rod|borrow/i.test(text))
        return {
          say: "Here, take it, but bring it back by dusk.",
          endConversation: false,
          thought: "Seems harmless.",
          offer: "fishing rod",
        };
      if (/relic|chapel|saw|see|know/i.test(text)) {
        // Each villager answers from what they hold: the culprit denies, the others say what they really know.
        if (culprit)
          return {
            say: "The relic? I never touched it.",
            endConversation: false,
            thought: "Keep calm.",
            offer: null,
          };
        if (holds(LANTERN_AT_MIDNIGHT))
          return {
            say: "I saw a lantern by the old well at midnight, but not who carried it.",
            endConversation: false,
            thought: "Strange hour.",
            offer: null,
          };
        if (holds(MARA_ARGUED_AGENT))
          return {
            say: "Mara argued with the bishop's agent last week. Loudly.",
            endConversation: false,
            thought: "Let's see.",
            offer: null,
          };
        return {
          say: "Someone had a lantern by the well last night, I'd bet on it.",
          endConversation: false,
          thought: "Just a guess.",
          offer: null,
        };
      }
      return {
        say: "Welcome to the village. What brings you here?",
        endConversation: false,
        thought: "A new face.",
        offer: null,
      };
    }
    if (purpose === CLAIMS_PURPOSE) return claimsFor(prompt);
    return undefined;
  });
  const replied = await replyToPlayer(said.value.world, conversation.id, brain, { cast });
  const world = observe(await runClaimChecks(replied.world, brain, { cast }));
  return {
    ...lab,
    world,
    calls: [...lab.calls, ...calls],
    note: `They answered at the highest priority.${replied.offer.kind === "given" ? " They handed you something." : ""}`,
  };
}

// --- brain-only demos (no world change) --------------------------------------------------------------------------

const AnswerSchema = z.strictObject({ answer: z.string().min(1) });

/** One call whose first reply is not JSON: the brain shows the model its mistake and asks once more. */
export async function askWithRetry(lab: Lab): Promise<Lab> {
  let tries = 0;
  const { brain, calls } = scriptedBrain(() =>
    tries++ === 0 ? mockRaw("Sure! The answer is: the well.") : { answer: "the well" },
  );
  await brain.think({
    purpose: "demo",
    system: "You are a test. Answer in JSON.",
    messages: [{ role: "user", content: "Where do people meet?" }],
    schema: AnswerSchema,
    priority: "near",
  });
  return {
    ...lab,
    calls: [...lab.calls, ...calls],
    note: "The first reply wasn't JSON, so it was rejected and the model was asked once more, with its mistake shown. The second reply passed.",
  };
}

/** Four calls into the queue at once: three far, then one from the player. Returns the order they ran in. */
export async function queueOrder(): Promise<string[]> {
  const order: string[] = [];
  const slow: Brain = {
    think: <T>(request: ThinkRequest<T>) =>
      new Promise((resolve) =>
        setTimeout(() => {
          order.push(`${request.purpose} (${request.priority ?? "far"})`);
          resolve({
            ok: true,
            value: {
              value: {} as T,
              tokens: { prompt: 0, completion: 0 },
              model: "demo",
              attempts: 1,
            },
          } as never);
        }, 20),
      ),
  };
  const queued = createQueuedBrain(slow, { maxConcurrent: 1 });
  const ask = (purpose: string, priority: Priority) =>
    queued.think({ purpose, priority, system: "", messages: [], schema: AnswerSchema });
  await Promise.all([
    ask("villager 1", "far"),
    ask("villager 2", "far"),
    ask("villager 3", "far"),
    ask("you", "player"),
  ]);
  return order;
}

/** How alike two texts are to the mock embedder (1 the same direction, 0 unrelated). */
export async function similarity(a: string, b: string): Promise<number> {
  const embedded = await createMockEmbedder().embed([a, b]);
  if (!embedded.ok) return 0;
  const [va = [], vb = []] = embedded.value;
  return cosineSimilarity(va, vb);
}

/** Minutes since the lab's day started, for the clock face. */
export function minuteOfDay(world: WorldState): number {
  return toTotalMinutes(world.time) % (24 * 60);
}

export function later(world: WorldState, minutes: number) {
  return advanceTime(world.time, minutes);
}

// --- the mystery (phase 11) ----------------------------------------------------------------------------------------

/** Moves time on to `day` at `minute`, an hour at a time so timeline scenes and the director happen when they should. */
export function skipTo(lab: Lab, day: number, minute: number): Lab {
  let world = lab.world;
  const target = toTotalMinutes({ day, minute });
  for (let now = toTotalMinutes(world.time); now < target; now = toTotalMinutes(world.time)) {
    world = observe(tick(world, Math.min(60, target - now)));
  }
  return {
    ...lab,
    world,
    note: `Time moved on to day ${day}, ${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}.`,
  };
}

/** Lets two whole days pass from now, so a player who found nothing gets stuck and the director steps in. */
export function waitTwoDays(lab: Lab): Lab {
  const day = lab.world.time.day + 2;
  const next = skipTo(lab, day, 8 * 60);
  const nudges = next.world.mystery?.nudgeLog.length ?? 0;
  return {
    ...next,
    note: `${next.note} ${nudges > (lab.world.mystery?.nudgeLog.length ?? 0) ? "The player was stuck, so the director nudged." : "No nudge: the player wasn't stuck, or it's too early."}`,
  };
}

/** The player accuses a villager (judged by code against the solution). */
export function accuseVillager(lab: Lab, npcId: NpcId): Lab {
  const outcome = applyPlayerCommand(lab.world, { type: "accuse", npc: npcId, factIds: [] });
  const event = outcome.events[0];
  const result = event?.type === "accused" ? event.result : undefined;
  return {
    ...lab,
    world: observe(outcome.world),
    note: outcome.rejection
      ? `✗ Refused: ${outcome.rejection.message}`
      : `You accused ${NAME_OF.get(npcId) ?? npcId}: ${result ?? "recorded"}.`,
  };
}

/** The player gives up: the run ends as abandoned. */
export function giveUp(lab: Lab): Lab {
  return {
    ...lab,
    world: abandonMystery(lab.world),
    note: "You gave up. The run is over: nobody thinks any more.",
  };
}
