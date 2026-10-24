import { STARTER_NPCS } from "@content/npcs";
import { idSchema } from "@shared/id-schemas";
import { GameTimeSchema } from "@sim/clock";
import { ActorIdSchema } from "@sim/actors";
import { z } from "zod";
import { knows } from "@sim/knowledge/knowledge";
import { JournalSchema } from "@sim/player/journal";
import type { WorldState } from "@sim/world";
/** Only the player's journal, never the world's hidden knowledge or mystery seed. */
export const ClueViewSchema = JournalSchema.shape.clues.element.extend({
  statement: z.string(),
  verified: z.literal(true),
});
export const RumorViewSchema = z.strictObject({
  id: idSchema("rumor"),
  statement: z.string(),
  source: ActorIdSchema,
  time: GameTimeSchema,
  disproved: z.boolean(),
});
export const PersonViewSchema = z.strictObject({
  id: idSchema("npc"),
  name: z.string(),
  role: z.string(),
  usualPlace: z.string(),
  clues: z.array(z.string()),
  rumors: z.array(z.string()),
});
export const PlaceViewSchema = z.strictObject({
  id: idSchema("loc"),
  name: z.string(),
  description: z.string(),
  clues: z.array(z.string()),
});
export const JournalViewSchema = JournalSchema.extend({
  lastAccusation: z.enum(["solved", "suspected", "wrong"]).nullable().default(null),
  canAccuse: z.boolean().default(false),
  places: z.array(PlaceViewSchema).default([]),
  people: z.array(PersonViewSchema).default([]),
  rumorDetails: z.array(RumorViewSchema).default([]),
  clueDetails: z.array(ClueViewSchema).default([]),
});
export type JournalView = z.infer<typeof JournalViewSchema>;
/** Time/space O(J + R), indexing R rumors and cloning only the player's journal records. */
export function getJournal(world: WorldState): JournalView {
  const clueDetails = world.journal.clues.flatMap((entry) => {
    const fact = world.facts[entry.factId];
    return fact?.truth && fact.clue && knows(world, "player", entry.factId)
      ? [{ ...entry, statement: fact.statement, verified: true as const }]
      : [];
  });
  const rumors = new Map(world.rumors.map((rumor) => [rumor.id, rumor]));
  const rumorDetails = world.journal.rumors.flatMap((entry) => {
    const rumor = rumors.get(entry.rumorId);
    if (!rumor) return [];
    const fact = rumor.factId ? world.facts[rumor.factId] : undefined;
    const disproved = Boolean(
      fact &&
      !fact.truth &&
      fact.contradicts?.some((id) => world.facts[id]?.truth && knows(world, "player", id)),
    );
    return [
      {
        id: rumor.id,
        statement: rumor.statement,
        source: entry.source,
        time: entry.time,
        disproved,
      },
    ];
  });
  const about = new Map<string, { clues: string[]; rumors: string[] }>();
  const add = (id: string, kind: "clues" | "rumors", text: string) => {
    let entry = about.get(id);
    if (!entry) {
      entry = { clues: [], rumors: [] };
      about.set(id, entry);
    }
    entry[kind].push(text);
  };
  for (const clue of clueDetails)
    for (const subject of world.facts[clue.factId]?.subjects ?? [])
      add(subject, "clues", clue.statement);
  for (const rumor of rumorDetails) {
    const original = rumors.get(rumor.id);
    for (const subject of (original?.factId ? world.facts[original.factId]?.subjects : []) ?? [])
      add(subject, "rumors", rumor.statement);
  }
  const profiles = new Map(STARTER_NPCS.map((profile) => [profile.id, profile]));
  const people = world.journal.metPeople.flatMap((id) => {
    const profile = profiles.get(id);
    if (!profile) return [];
    const related = about.get(id);
    return [
      {
        id,
        name: profile.name,
        role: profile.role,
        usualPlace: world.graph.locations[profile.homeId]?.name ?? "Unknown",
        clues: related?.clues ?? [],
        rumors: related?.rumors ?? [],
      },
    ];
  });
  const places = world.journal.visitedPlaces.flatMap((id) => {
    const place = world.graph.locations[id];
    return place
      ? [
          {
            id,
            name: place.name,
            description: place.description,
            clues: about.get(id)?.clues ?? [],
          },
        ]
      : [];
  });
  const accusation = world.events.findLast(
    (event) => event.type === "accused" && event.actorId === "player",
  );
  return structuredClone({
    ...world.journal,
    clueDetails,
    rumorDetails,
    people,
    places,
    lastAccusation: accusation?.type === "accused" ? (accusation.result ?? null) : null,
    canAccuse: world.mystery !== null && world.outcome === null,
  });
}
