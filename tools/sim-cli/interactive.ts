import type { LocationId, NpcId, ObjectId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { formatTime } from "@sim/clock";
import { activeConversationOf } from "@sim/conversation/session";
import { inventoryOf } from "@sim/inventory";
import { mysteryProgress } from "@sim/mystery/progress";
import { visibleObjectsAt } from "@sim/perception";
import type { NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import type { ScriptCommand } from "./player-script";
import type { PauseAnswer, PauseContext } from "./runner";

// Playing the sim by typing (spec 192). The run pauses on each full game hour and reads commands until you carry on.
// The parser is deliberately plain: a verb and names, matched loosely against what is in the world.

export const INTERACTIVE_HELP = [
  "Commands (names can be partial: `go riv`, `talk to`):",
  "  go <place>            walk somewhere           talk <villager>   start a conversation",
  "  say <words>           speak (in a conversation, they answer)",
  "  give <thing> <who>    hand something over      take <thing>      pick something up",
  "  drop <thing>          put something down       accuse <villager> name the culprit",
  "  look                  where you are, who's here, what's around",
  "  journal               your clues and the rumours you've heard",
  "  wait <minutes>        let time pass (at least to the next hour)",
  "  (enter)               carry on to the next hour        quit   end the run",
];

export type Parsed =
  | { readonly kind: "command"; readonly cmd: ScriptCommand }
  | { readonly kind: "continue"; readonly minutes: number }
  | { readonly kind: "quit" }
  | { readonly kind: "info"; readonly lines: readonly string[] }
  | { readonly kind: "error"; readonly message: string };

/** The id whose name (or id) starts with, or contains, `query`, ignoring case and a leading "the". */
function match<K extends string>(
  query: string,
  names: Readonly<Partial<Record<K, string>>>,
): K | null {
  const q = query
    .toLowerCase()
    .replace(/^the\s+/, "")
    .trim();
  if (q === "") return null;
  const entries = Object.entries(names) as [K, string][];
  const plain = (text: string) => text.toLowerCase().replace(/^the\s+/, "");
  return (
    entries.find(([, name]) => plain(name) === q)?.[0] ??
    entries.find(([id, name]) => plain(name).startsWith(q) || id.endsWith(`:${q}`))?.[0] ??
    entries.find(([, name]) => plain(name).includes(q))?.[0] ??
    null
  );
}

function places(world: WorldState): Record<LocationId, string> {
  const out: Record<string, string> = {};
  for (const [id, location] of Object.entries(world.graph.locations)) out[id] = location.name;
  return out;
}

function villagers(world: WorldState, names: NameLookup): Record<NpcId, string> {
  const out: Record<string, string> = {};
  for (const id of Object.keys(world.npcs)) out[id] = names.actors[id as NpcId] ?? id;
  return out;
}

function objectsIn(world: WorldState, ids: readonly ObjectId[]): Record<ObjectId, string> {
  const out: Record<string, string> = {};
  for (const id of ids) out[id] = world.objects[id]?.name ?? id;
  return out;
}

/** Turns one typed line into a command, an instruction to carry on, or something to show. Pure. */
export function parseLine(input: string, world: WorldState, names: NameLookup): Parsed {
  const line = input.trim();
  if (line === "" || line === "next") return { kind: "continue", minutes: 60 };
  const [verb = "", ...rest] = line.split(/\s+/);
  const arg = rest.join(" ");
  switch (verb.toLowerCase()) {
    case "help":
    case "?":
      return { kind: "info", lines: INTERACTIVE_HELP };
    case "quit":
    case "exit":
      return { kind: "quit" };
    case "wait": {
      const minutes = Number(arg);
      return Number.isInteger(minutes) && minutes > 0
        ? { kind: "continue", minutes }
        : { kind: "error", message: "wait how long? e.g. `wait 60`" };
    }
    case "go": {
      const to = match(arg, places(world));
      return to
        ? { kind: "command", cmd: { type: "move_to", to } }
        : { kind: "error", message: `no place called "${arg}"` };
    }
    case "talk": {
      const to = match(arg.replace(/^to\s+/, ""), villagers(world, names));
      return to
        ? { kind: "command", cmd: { type: "talk", to } }
        : { kind: "error", message: `nobody called "${arg}"` };
    }
    case "accuse": {
      const npc = match(arg, villagers(world, names));
      return npc
        ? { kind: "command", cmd: { type: "accuse", npc, factIds: [] } }
        : { kind: "error", message: `nobody called "${arg}"` };
    }
    case "say":
      return arg
        ? { kind: "command", cmd: { type: "say", text: arg } }
        : { kind: "error", message: "say what?" };
    case "take": {
      const objectId = match(arg, objectsIn(world, visibleObjectsAt(world, world.player.location)));
      return objectId
        ? { kind: "command", cmd: { type: "pick_up", objectId } }
        : { kind: "error", message: `you see no "${arg}" here` };
    }
    case "drop": {
      const objectId = match(arg, objectsIn(world, inventoryOf(world, PLAYER)));
      return objectId
        ? { kind: "command", cmd: { type: "drop", objectId } }
        : { kind: "error", message: `you aren't carrying "${arg}"` };
    }
    case "give": {
      // The last word is who; everything before it is the thing.
      const who = rest.at(-1) ?? "";
      const thing = rest.slice(0, -1).join(" ");
      const objectId = match(thing, objectsIn(world, inventoryOf(world, PLAYER)));
      const to = match(who, villagers(world, names));
      if (!objectId) return { kind: "error", message: `you aren't carrying "${thing}"` };
      if (!to) return { kind: "error", message: `nobody called "${who}"` };
      return { kind: "command", cmd: { type: "give", objectId, to } };
    }
    case "look":
      return { kind: "info", lines: lookLines(world, names) };
    case "journal":
      return { kind: "info", lines: journalLines(world) };
    default:
      return { kind: "error", message: `unknown command "${verb}" (type help)` };
  }
}

/** Where the player is, who is there, what can be seen, and what they carry. */
export function lookLines(world: WorldState, names: NameLookup): string[] {
  const here = world.player.location;
  const people = Object.values(world.npcs)
    .filter((npc) => npc.location === here)
    .map((npc) => names.actors[npc.id] ?? npc.id);
  const seen = visibleObjectsAt(world, here).map((id) => world.objects[id]?.name ?? id);
  const carried = inventoryOf(world, PLAYER).map((id) => world.objects[id]?.name ?? id);
  const talking = activeConversationOf(world, PLAYER);
  return [
    `${formatTime(world.time)} · you are at ${world.graph.locations[here]?.name ?? here}`,
    `  here: ${people.length ? people.join(", ") : "nobody"}`,
    `  you see: ${seen.length ? seen.join(", ") : "nothing of note"}`,
    `  you carry: ${carried.length ? carried.join(", ") : "nothing"}`,
    ...(talking ? ["  you are in a conversation (say something, or walk away to end it)"] : []),
  ];
}

/** The player's clues, the rumours they've heard, and how far along the mystery they are. */
export function journalLines(world: WorldState): string[] {
  const clues = world.journal.clues.map(
    (c) => `  ✓ ${world.facts[c.factId]?.statement ?? c.factId}`,
  );
  const rumors = world.journal.rumors.map(
    (r) => `  ? ${world.rumors.find((x) => x.id === r.rumorId)?.statement ?? r.rumorId}`,
  );
  const progress = mysteryProgress(world);
  return [
    "Journal",
    ...(clues.length ? clues : ["  no clues yet"]),
    ...(rumors.length ? ["Rumours:", ...rumors] : []),
    ...(world.mystery ? [`Required facts held: ${progress.known}/${progress.total}`] : []),
  ];
}

/** Reads the next typed line, after showing `prompt`; null when the input has ended. */
export type ReadLine = (prompt: string) => Promise<string | null>;

/** The pause hook for `--interactive`: reads lines until you carry on or quit. The end of the input quits. */
export function interactivePause(
  readLine: ReadLine,
  print: (lines: readonly string[]) => void,
): (context: PauseContext) => Promise<PauseAnswer> {
  let first = true;
  return async (context) => {
    if (first) {
      print(INTERACTIVE_HELP);
      first = false;
    }
    print(lookLines(context.world(), context.names()));
    for (;;) {
      const input = await readLine(`${formatTime(context.world().time)} > `);
      if (input === null) return { quit: true, minutes: 0 };
      const parsed = parseLine(input, context.world(), context.names());
      switch (parsed.kind) {
        case "continue":
          return { quit: false, minutes: parsed.minutes };
        case "quit":
          return { quit: true, minutes: 0 };
        case "info":
          print(parsed.lines);
          break;
        case "error":
          print([`  ${parsed.message}`]);
          break;
        case "command":
          await context.apply(parsed.cmd);
          if (context.world().outcome !== null) return { quit: false, minutes: 60 };
          break;
      }
    }
  };
}

/** A `ReadLine` over a stream of lines (a readline interface): lines typed or piped ahead are kept, not lost. */
export function lineReader(lines: AsyncIterable<string>, write: (text: string) => void): ReadLine {
  const iterator = lines[Symbol.asyncIterator]();
  return async (prompt) => {
    write(prompt);
    const next = await iterator.next();
    if (next.done) return null;
    return next.value;
  };
}
