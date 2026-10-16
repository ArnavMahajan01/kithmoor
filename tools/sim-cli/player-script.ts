import { readFileSync } from "node:fs";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { err, ok, type Result } from "@shared/result";
import { MINUTES_PER_DAY, toTotalMinutes, type GameTime } from "@sim/clock";
import { PlayerCommandSchema } from "@sim/player/commands";

// A scripted player (spec 191): a JSON list of timed commands the harness carries out as if someone typed them, so a
// run can be repeated exactly. There is no branching: every command runs at its time whatever happened before it, and a
// command the world refuses is simply refused (and recorded), as it would be for a person.
//
//   [{ "at": "Day 2 09:00", "cmd": { "type": "move_to", "to": "loc:well" } },
//    { "at": "Daily 10:00", "cmd": { "type": "visit", "npc": "npc:tom" } }]
//
// `at` is "Day N HH:MM", or "Daily HH:MM" for every day of the run. `cmd` is any player command (the seven actions,
// `talk`, `accuse`), or `visit`: walk to wherever that villager is right now. A `say` while the player is in a
// conversation is a line in it, and the villager answers.

export const ScriptCommandSchema = z.union([
  PlayerCommandSchema,
  z.strictObject({ type: z.literal("visit"), npc: idSchema("npc") }),
]);
export type ScriptCommand = z.infer<typeof ScriptCommandSchema>;

const AT_PATTERN = /^(?:Day (\d+)|Daily) ([01]\d|2[0-3]):([0-5]\d)$/;

export const TimedCommandSchema = z.strictObject({
  at: z.string().regex(AT_PATTERN, 'use "Day N HH:MM" or "Daily HH:MM"'),
  cmd: ScriptCommandSchema,
});
export type TimedCommand = z.infer<typeof TimedCommandSchema>;

export const PlayerScriptSchema = z.array(TimedCommandSchema);
export type PlayerScript = z.infer<typeof PlayerScriptSchema>;

/** A command at the time it is due. `order` is its place in the script, for commands due at the same minute. */
export interface DueCommand {
  readonly time: GameTime;
  readonly cmd: ScriptCommand;
  readonly order: number;
}

/** "Day 2 09:05". The same format `at` uses, so a run's commands can be written back as a script. */
export function formatAt(time: GameTime): string {
  const hh = String(Math.floor(time.minute / 60)).padStart(2, "0");
  const mm = String(time.minute % 60).padStart(2, "0");
  return `Day ${time.day} ${hh}:${mm}`;
}

/**
 * Every command of `script` due from `from` (included) to `until` (excluded), in time order, ties in script order.
 * "Daily" entries are repeated for each day in that span. Time O(S · D log(S · D)) for S entries over D days.
 */
export function scheduleScript(
  script: PlayerScript,
  from: GameTime,
  until: GameTime,
): DueCommand[] {
  const start = toTotalMinutes(from);
  const end = toTotalMinutes(until);
  const due: DueCommand[] = [];
  script.forEach((entry, order) => {
    const match = AT_PATTERN.exec(entry.at);
    if (!match) return;
    const minute = Number(match[2]) * 60 + Number(match[3]);
    const days = match[1]
      ? [Number(match[1])]
      : range(from.day, Math.ceil(end / MINUTES_PER_DAY) + 1);
    for (const day of days) {
      const total = toTotalMinutes({ day, minute });
      if (total >= start && total < end) due.push({ time: { day, minute }, cmd: entry.cmd, order });
    }
  });
  return due.sort((a, b) => toTotalMinutes(a.time) - toTotalMinutes(b.time) || a.order - b.order);
}

function range(first: number, last: number): number[] {
  const days: number[] = [];
  for (let day = first; day <= last; day += 1) days.push(day);
  return days;
}

/** Parses a script's JSON text. Bad JSON or a bad entry is a readable error. */
export function parsePlayerScript(text: string): Result<PlayerScript, string> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (thrown) {
    return err(`not valid JSON: ${thrown instanceof Error ? thrown.message : String(thrown)}`);
  }
  const parsed = PlayerScriptSchema.safeParse(json);
  return parsed.success ? ok(parsed.data) : err(z.prettifyError(parsed.error));
}

/** Reads and parses a script file. */
export function readPlayerScript(path: string): Result<PlayerScript, string> {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (thrown) {
    return err(
      `could not read ${path}: ${thrown instanceof Error ? thrown.message : String(thrown)}`,
    );
  }
  const parsed = parsePlayerScript(text);
  return parsed.ok ? parsed : err(`${path}: ${parsed.error}`);
}
