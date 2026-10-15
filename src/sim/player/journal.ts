import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { FactId, RumorId } from "@shared/ids";
import { ActorIdSchema, type ActorId } from "../actors";
import { clipText } from "../actions/common";
import { GameTimeSchema } from "../clock";
import { KnowledgeSourceSchema, type KnowledgeSource } from "../knowledge/source";
import type { WorldState } from "../world";

// The player's automatic record (spec 171), kept in the world so it is saved with it. Clues are only real facts marked
// `clue` that the player has come to hold; rumors are what the player has heard that nobody could back up. Code fills
// both; the player can add their own notes. The journal screen comes later.

export const JOURNAL_NOTE_MAX_CHARS = 280;

export const JournalSchema = z.strictObject({
  /** Clue facts the player holds, in the order learned. */
  clues: z.array(
    z.strictObject({
      factId: idSchema("fact"),
      source: KnowledgeSourceSchema,
      time: GameTimeSchema,
    }),
  ),
  /** Rumors the player has heard, in the order first heard; `source` is who they heard it from. */
  rumors: z.array(
    z.strictObject({ rumorId: idSchema("rumor"), source: ActorIdSchema, time: GameTimeSchema }),
  ),
  /** The player's own notes, oldest first. */
  notes: z.array(z.string().min(1).max(JOURNAL_NOTE_MAX_CHARS)),
});
export type Journal = z.infer<typeof JournalSchema>;

export function emptyJournal(): Journal {
  return { clues: [], rumors: [], notes: [] };
}

/**
 * Adds a clue the player has just learned, unless the fact is not a clue or is already there. Called by `learn`, so
 * nothing but a real fact can become a clue. O(C) for C clues.
 */
export function addClue(world: WorldState, factId: FactId, source: KnowledgeSource): WorldState {
  if (!world.facts[factId]?.clue) return world;
  if (world.journal.clues.some((clue) => clue.factId === factId)) return world;
  const clue = { factId, source, time: world.time };
  return { ...world, journal: { ...world.journal, clues: [...world.journal.clues, clue] } };
}

/** Adds a rumor the player has just heard from `source`, once per rumor. Called by `spreadRumor`. O(R). */
export function addHeardRumor(world: WorldState, rumorId: RumorId, source: ActorId): WorldState {
  if (world.journal.rumors.some((rumor) => rumor.rumorId === rumorId)) return world;
  const heard = { rumorId, source, time: world.time };
  return { ...world, journal: { ...world.journal, rumors: [...world.journal.rumors, heard] } };
}

/** Adds the player's own note, trimmed and cut to `JOURNAL_NOTE_MAX_CHARS`; a blank note is ignored. O(N). */
export function addNote(world: WorldState, text: string): WorldState {
  const note = clipText(text, JOURNAL_NOTE_MAX_CHARS);
  if (note === "") return world;
  return { ...world, journal: { ...world.journal, notes: [...world.journal.notes, note] } };
}
