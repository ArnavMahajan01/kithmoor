import type { NpcProfile } from "@sim/npc-profile";
import type { NpcState } from "@sim/npc-state";
import { block } from "../helpers";

// Who the villager is: the fixed profile plus how they feel right now, in a few short lines. No secrets here: what
// a villager hides is not part of the persona.

/** Backstory shown in a prompt, in characters. The profile allows more; the prompt stays short. */
export const PERSONA_BACKSTORY_MAX_CHARS = 280;

/** Energy to words. Each entry applies from its `min` upward. */
const ENERGY_WORDS = [
  { min: 70, word: "rested" },
  { min: 40, word: "a little tired" },
  { min: 15, word: "tired" },
  { min: 0, word: "exhausted" },
] as const;

/** Hunger to words. Each entry applies from its `min` upward. */
const HUNGER_WORDS = [
  { min: 75, word: "starving" },
  { min: 50, word: "hungry" },
  { min: 25, word: "a little hungry" },
  { min: 0, word: "not hungry" },
] as const;

function wordFor(table: readonly { min: number; word: string }[], value: number): string {
  return table.find((entry) => value >= entry.min)?.word ?? "";
}

/** "rested", "tired", "exhausted"… for an energy value 0–100. O(1). */
export function energyWord(energy: number): string {
  return wordFor(ENERGY_WORDS, energy);
}

/** "not hungry", "hungry", "starving"… for a hunger value 0–100. O(1). */
export function hungerWord(hunger: number): string {
  return wordFor(HUNGER_WORDS, hunger);
}

/** The backstory cut at the end of a whole sentence that fits in `max` characters (or the first sentence). O(length). */
export function shortBackstory(
  backstory: string,
  max: number = PERSONA_BACKSTORY_MAX_CHARS,
): string {
  const sentences = backstory.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [backstory];
  let kept = "";
  for (const sentence of sentences) {
    const next = `${kept}${sentence}`;
    if (kept !== "" && next.trim().length > max) break;
    kept = next;
  }
  return kept.trim();
}

/** Fixed profile text. O(length of profile text); no mood, place, conversation or mystery state. */
function profileLines(profile: NpcProfile): string[] {
  return [
    `You are ${profile.name}, ${profile.age}, the ${profile.role.toLowerCase()}. Your traits: ${profile.traits.join(", ")}.`,
    `How you speak: ${profile.speechStyle}`,
    `Your story: ${shortBackstory(profile.backstory)}`,
  ];
}
function feelingLine(state: Pick<NpcState, "mood" | "energy" | "hunger">): string {
  return `Right now you feel ${state.mood}, you are ${energyWord(state.energy)}, and you are ${hungerWord(state.hunger)}.`;
}
/** Static per-NPC prefix, before dynamic context. O(length of profile text). */
export function personaProfileBlock(profile: NpcProfile): string {
  return block("Who you are", profileLines(profile));
}
/** Dynamic state stays after the fixed prefix. O(length of note and mood). */
export function personaStateBlock(
  state: Pick<NpcState, "mood" | "energy" | "hunger">,
  note = "",
): string {
  return block("Right now", [note, feelingLine(state)]);
}

/**
 * The villager in a few lines: name, age, role, traits, how they speak, a short backstory, the running mystery's note
 * on them if any (`note`, spec 175, such as what weighs on them), and their mood, energy, and hunger in words. Time
 * O(length of the profile text).
 */
export function personaBlock(
  profile: NpcProfile,
  state: Pick<NpcState, "mood" | "energy" | "hunger">,
  note = "",
): string {
  return block("Who you are", [...profileLines(profile), note, feelingLine(state)]);
}

/**
 * The villager in one line, for background prompts (importance, reflection) that need to know who is thinking but not
 * how they feel right now: "Mara, 41, the chapel keeper. Traits: careful, proud." O(length of the profile text).
 */
export function personaLine(profile: Pick<NpcProfile, "name" | "age" | "role" | "traits">): string {
  return `${profile.name}, ${profile.age}, the ${profile.role.toLowerCase()}. Traits: ${profile.traits.join(", ")}.`;
}
