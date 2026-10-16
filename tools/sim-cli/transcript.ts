import { formatTime } from "@sim/clock";
import { describeEvent } from "@sim/event-text";
import type { WorldEvent } from "@sim/events";
import type { NameLookup } from "@sim/perception-text";
import type { DaySummary } from "./report";

// The readable side of a run (spec 188): each event as a sentence (`describeEvent`), under a heading for the minute
// it happened, coloured by kind. The same text, without colour, goes to `transcript.txt`.

export type LineKind =
  "thought" | "speech" | "system" | "rejection" | "plain" | "heading" | "summary";

export interface TranscriptLine {
  readonly kind: LineKind;
  readonly text: string;
}

const ANSI: Record<LineKind, string> = {
  thought: "\x1b[38;5;141m", // violet
  speech: "\x1b[97m", // white
  system: "\x1b[38;5;37m", // teal
  rejection: "\x1b[31m", // red
  plain: "\x1b[37m",
  heading: "\x1b[2m",
  summary: "\x1b[1m",
};
const RESET = "\x1b[0m";

/** Bookkeeping events that would only be noise in a transcript. A failed decision is kept (it used the fallback). */
function hidden(event: WorldEvent): boolean {
  return event.type === "think_started" || (event.type === "think_finished" && event.ok);
}

function kindOf(event: WorldEvent): LineKind {
  switch (event.type) {
    case "thought":
      return "thought";
    case "said":
      return "speech";
    case "action_rejected":
      return "rejection";
    case "scene":
    case "claim_checked":
    case "conversation_started":
    case "conversation_ended":
    case "accused":
    case "narrated":
    case "property_changed":
    case "think_finished":
      return "system";
    default:
      return "plain";
  }
}

const VERDICTS = {
  solved: "solved: the right person, and the evidence to show it",
  suspected: "suspected: the right person, but not enough to show it yet",
  wrong: "wrong: they didn't do it",
} as const;

/** How an accusation was judged, for the transcript only (villagers see the accusation, not the judging). */
function verdict(event: WorldEvent): string {
  return event.type === "accused" && event.result ? ` Judged ${VERDICTS[event.result]}.` : "";
}

/**
 * Turns events into transcript lines: a heading each time the minute changes (`lastTime` is the heading printed before,
 * so a heading isn't repeated across calls), then one indented sentence per event. O(E).
 */
export function transcriptLines(
  events: readonly WorldEvent[],
  names: NameLookup,
  lastTime: { value: string | null },
): TranscriptLine[] {
  const lines: TranscriptLine[] = [];
  for (const event of events) {
    if (hidden(event)) continue;
    const time = formatTime(event.time);
    if (time !== lastTime.value) {
      lines.push({ kind: "heading", text: `── ${time} ──` });
      lastTime.value = time;
    }
    const text = (describeEvent(event, names, null) + verdict(event))
      .split("\n")
      .map((line) => `  ${line}`)
      .join("\n");
    lines.push({ kind: kindOf(event), text });
  }
  return lines;
}

/** A day's summary as a few aligned lines (spec 189). */
export function daySummaryLines(summary: DaySummary): TranscriptLine[] {
  const purposes = Object.entries(summary.callsByPurpose)
    .sort(([, a], [, b]) => b - a)
    .map(([purpose, n]) => `${purpose} ${n}`)
    .join(", ");
  const claims = summary.claims;
  const rows = [
    `═══ Day ${summary.day} summary ═══`,
    `  model calls     ${summary.calls}${purposes ? ` (${purposes})` : ""}${summary.failedCalls ? `, ${summary.failedCalls} failed` : ""}`,
    `  latency         avg ${summary.avgLatencyMs} ms · p95 ${summary.p95LatencyMs} ms · decisions avg ${summary.avgDecisionLatencyMs} ms`,
    `  fallbacks       ${summary.fallbacks}    referee calls ${summary.refereeCalls}`,
    `  facts learned   ${summary.factsLearned}    rumours ${summary.rumorsCreated}    lies ${summary.lies}`,
    `  claims          valid ${claims.valid} · hallucinated ${claims.hallucinated} (caught ${summary.hallucinationsCaught}) · mistaken ${claims.mistaken} · unverified ${claims.unverified}`,
    `  mystery         ${summary.mystery ? `${summary.mystery.known}/${summary.mystery.total} required facts` : "none"} · director nudges ${summary.nudges}`,
    `  villagers       ${summary.villagerEvents} things done${summary.stalled ? " · STALLED" : ""}`,
  ];
  return rows.map((text) => ({ kind: "summary" as const, text }));
}

/** Whether to colour output: a terminal, and NO_COLOR not set (FORCE_COLOR forces it on). */
export function useColor(stream: { isTTY?: boolean }, env: NodeJS.ProcessEnv): boolean {
  if (env["FORCE_COLOR"] !== undefined && env["FORCE_COLOR"] !== "0") return true;
  if (env["NO_COLOR"] !== undefined) return false;
  return stream.isTTY === true;
}

/** One line for the terminal, coloured or not. */
export function paint(line: TranscriptLine, color: boolean): string {
  return color ? `${ANSI[line.kind]}${line.text}${RESET}` : line.text;
}
