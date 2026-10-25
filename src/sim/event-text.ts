import { assertNever } from "@shared/assert-never";
import { objectPhrase } from "./actions/rejection";
import type { ActorId } from "./actors";
import type { EndReason } from "./conversation/types";
import type { WorldEvent } from "./events";
import type { NameLookup } from "./perception-text";

// Readable lines for transcripts and memories. Pure text from the event's own fields; no model paraphrasing.
// The viewpoint changes the wording: "You picked up the rope" for the one who did it, "Tom picked up the rope"
// for anyone else, and "gave you" for the one who received.

/** What an `action_rejected` event's action was, in words. */
const ACTION_VERBS: Readonly<Record<string, string>> = {
  move_to: "walk there",
  pick_up: "pick something up",
  drop: "put something down",
  give: "give something away",
  say: "say that",
  use: "use that",
  wait: "wait",
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Why a conversation ended, as the end of a sentence. */
const END_REASON_WORDS: Readonly<Record<EndReason, string>> = {
  finished: "",
  max_turns: " (it had gone on long enough)",
  left: " (someone left)",
  interrupted: " (they were interrupted)",
  idle: " (nobody had anything more to say)",
  no_reply: " (someone could not think what to say)",
};

/** "Mara and Tom", "Mara, Tom and Elda". O(N). */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;
}

/**
 * One sentence describing an event (a thought also lists its intent and plan on indented lines), from the point of
 * view of `viewpoint` (an actor), or `null` for a neutral narrator who names everyone. Ids without a name become "someone", "something", or "somewhere" rather than
 * appearing raw. Exhaustive over event types: adding one without describing it won't compile. O(1).
 */
export function describeEvent(
  event: WorldEvent,
  names: NameLookup,
  viewpoint: ActorId | null,
): string {
  const who = (id: ActorId) => {
    if (id === viewpoint) return "you";
    return names.actors[id] ?? "someone";
  };
  const subject = capitalize(
    event.actorId === undefined
      ? "someone"
      : event.actorId === viewpoint
        ? "you"
        : (names.actors[event.actorId] ?? "someone"),
  );
  const thing = (id: string) => {
    const name = names.objects[id as keyof typeof names.objects];
    return name ? objectPhrase(name) : "something";
  };
  const place = (id: string) => names.locations[id as keyof typeof names.locations] ?? "somewhere";
  const self = event.actorId === viewpoint;

  switch (event.type) {
    case "moved":
      return `${subject} set off for ${place(event.to)} (${event.minutes} minutes).`;
    case "arrived":
      return `${subject} arrived at ${place(event.locationId)}.`;
    case "picked_up":
      return `${subject} picked up ${thing(event.objectId)}.`;
    case "dropped":
      return "inside" in event.to
        ? `${subject} put ${thing(event.objectId)} into ${thing(event.to.inside)}.`
        : `${subject} dropped ${thing(event.objectId)}.`;
    case "gave":
      return event.recipientId === viewpoint
        ? `${subject} gave you ${thing(event.objectId)}.`
        : `${subject} gave ${thing(event.objectId)} to ${who(event.recipientId)}.`;
    case "said": {
      const line = JSON.stringify(event.text);
      if (event.toId === null) return `${subject} said: ${line}`;
      return `${subject} said to ${who(event.toId)}: ${line}`;
    }
    case "used": {
      if (self) return event.result;
      const target = event.targetId;
      if (target === null) return `${subject} used ${thing(event.objectId)}.`;
      const onWhom =
        target === event.actorId
          ? "themselves"
          : target.startsWith("obj:")
            ? thing(target)
            : who(target as ActorId);
      return `${subject} used ${thing(event.objectId)} on ${onWhom}.`;
    }
    case "consumed":
      return `${capitalize(thing(event.objectId))} was used up.`;
    case "property_changed": {
      const object = capitalize(thing(event.objectId));
      const property = event.property.replaceAll("_", " ");
      if (typeof event.to === "boolean") {
        return event.to ? `${object} became ${property}.` : `${object} is no longer ${property}.`;
      }
      if (event.to === null) return `${object}'s ${property} was cleared.`;
      const from = event.from === null ? "" : ` from ${String(event.from)}`;
      return `${object}'s ${property} changed${from} to ${event.to}.`;
    }
    case "narrated":
      return event.text;
    case "waited": {
      const label = event.activity === "waiting" ? "" : `, ${event.activity}`;
      return `${subject} waited ${event.minutes} minutes${label}.`;
    }
    case "action_rejected": {
      const verb = ACTION_VERBS[event.action] ?? event.action;
      return self ? `You could not ${verb}: ${event.reason}` : `${subject} could not ${verb}.`;
    }
    case "thought": {
      // A thought is private: other villagers only see that someone is lost in thought. The one who had it, and the
      // neutral narrator (transcripts, debugging), see it in full.
      if (viewpoint !== null && !self) return `${subject} seemed lost in thought.`;
      const lines = [`${subject} thought: ${JSON.stringify(event.text)}`];
      if (event.intent !== undefined) lines.push(`  Intent: ${event.intent}`);
      if (event.steps !== undefined && event.steps.length > 0) {
        lines.push("  Plan:");
        for (const step of event.steps) {
          const mark = step.ok ? "✓" : "✗";
          lines.push(
            `    ${mark} ${step.text}${step.reason === undefined ? "" : ` (${step.reason})`}`,
          );
        }
      }
      return lines.join("\n");
    }
    case "filter_blocked":
      return `Text check blocked ${event.direction} (${event.category}).`;
    case "think_started":
      return `${subject} began to think.`;
    case "think_finished":
      return event.ok ? `${subject} finished thinking.` : `${subject} could not think it through.`;
    case "conversation_started":
    case "conversation_ended": {
      // The viewpoint comes first when they were in it: "You and Tom started talking."
      const ordered = [...event.participants].sort(
        (a, b) => Number(b === viewpoint) - Number(a === viewpoint),
      );
      const people = capitalize(joinNames(ordered.map(who)));
      if (event.type === "conversation_started") return `${people} started talking.`;
      const lines = event.lineCount === 1 ? "1 line" : `${event.lineCount} lines`;
      return `${people} stopped talking after ${lines}${END_REASON_WORDS[event.reason]}.`;
    }
    case "accused":
      return event.npcId === viewpoint
        ? `${subject} accused you.`
        : `${subject} accused ${who(event.npcId)}.`;
    case "claim_checked":
      // Bookkeeping shown under the speech it checks, the same from every viewpoint (nobody perceives it).
      if (event.category === "valid") return `  ✓ ${event.factId ?? "fact"}`;
      if (event.category === "lie") return `  ✗ lie: ${event.factId ?? "unknown fact"}`;
      return `  ≈ rumor: ${JSON.stringify(event.statement)}`;
    case "scene":
      // Told the same from every viewpoint: nobody in the village did it.
      return event.kind === "say" && event.speaker
        ? `${event.speaker} said: ${JSON.stringify(event.text)}`
        : event.text;
    default:
      return assertNever(event);
  }
}
