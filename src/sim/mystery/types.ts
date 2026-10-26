import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import type { FactId, NpcId } from "@shared/ids";
import { ActorIdSchema } from "../actors";
import { GameTimeSchema, type GameTime } from "../clock";
import { FactIdSchema, FactSchema } from "../knowledge/facts";
import { SecrecySchema } from "../knowledge/secrets";
import { LocationIdSchema } from "../locations";
import { GOALS_MAX } from "../npc-profile";
import { ObjectIdSchema } from "../objects";
import { PlacementSchema } from "../placement";
import { PropertyNameSchema, propertyValueFits } from "../properties";

// One file defines a whole mystery (spec 172): the facts that are true and false, who knows what and who hides what at
// the start, where things are, what each villager is set on, the solution the accusation is judged against, fixed
// things that happen on certain days (the timeline, spec 177), and the ways the director may expose a clue (spec 180).
// A seed is data in src/content/mysteries; applyMysterySeed (apply.ts) merges it into a new world.

const NpcIdSchema = idSchema("npc");
const TEXT_MAX_CHARS = 280;
const text = z.string().trim().min(1).max(TEXT_MAX_CHARS);
/** Ids inside a seed (the seed's own, timeline entries): lowercase letters, digits, `-` and `_`. */
const slug = z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, "use lowercase letters, digits, - and _");

/** A property and the value it is set to, checked against the closed vocabulary (invariant 9). */
const PropertyChangeSchema = z
  .strictObject({
    objectId: ObjectIdSchema,
    property: PropertyNameSchema,
    value: z.union([z.boolean(), z.number()]),
  })
  .refine((change) => propertyValueFits(change.property, change.value), {
    message: "the value is the wrong kind for the property",
  });

export const TIMELINE_KINDS = ["arrive", "say", "reveal"] as const;

/**
 * Something fixed that happens at a set time (spec 177), whatever the villagers are doing: someone from outside the
 * village arrives (`arrive`), says a line written here (`say`), or something in the world changes (`reveal`). It
 * becomes a `scene` event at its place; whoever is there sees it and learns the facts in `teaches`. A timeline event
 * never decides anything for a villager.
 */
export const TimelineEventSchema = z
  .strictObject({
    id: slug,
    at: GameTimeSchema,
    kind: z.enum(TIMELINE_KINDS),
    /** For an arriving member of the cast, as distinct from an unnamed visitor. */
    npcId: idSchema("npc").optional(),
    locationId: LocationIdSchema,
    /** What happens, as told to anyone there; for `say`, the words themselves. */
    text,
    /** Who speaks, for `say` ("The bishop's agent"). Never a villager: villagers only speak for themselves. */
    speaker: z.string().trim().min(1).max(60).optional(),
    /** Facts everyone there learns by seeing or hearing it. */
    teaches: z.array(FactIdSchema).optional(),
    /** For `reveal`: the property that changes. */
    change: PropertyChangeSchema.optional(),
  })
  .superRefine((event, ctx) => {
    if (event.npcId && event.kind !== "arrive")
      ctx.addIssue({
        code: "custom",
        path: ["npcId"],
        message: "only an arrive event may name a cast arrival",
      });
    if (event.kind === "say" && !event.speaker) {
      ctx.addIssue({ code: "custom", path: ["speaker"], message: "a `say` needs a speaker" });
    }
    if (event.kind === "reveal" && !event.change) {
      ctx.addIssue({ code: "custom", path: ["change"], message: "a `reveal` needs a change" });
    }
  });

export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

/**
 * A way the director may expose a clue when the player is stuck (spec 180), always through the world, never through
 * a villager's words:
 * - `reveal`: a hidden thing becomes visible ("the loose stone at the well has shifted after the rain");
 * - `approach`: a villager who knows the fact is given a goal, for today only, to go where the player is;
 * - `scene`: something witnessable happens at a place later today, teaching the fact to whoever sees it.
 */
export const NudgeSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("reveal"),
    factId: FactIdSchema,
    locationId: LocationIdSchema,
    change: PropertyChangeSchema,
    text,
  }),
  z.strictObject({ kind: z.literal("approach"), factId: FactIdSchema, npc: NpcIdSchema }),
  z.strictObject({
    kind: z.literal("scene"),
    factId: FactIdSchema,
    locationId: LocationIdSchema,
    /** Minute of the day it happens (0–1439); if that has passed today, it happens straight away. */
    minute: z.number().int().min(0).max(1439),
    text,
  }),
]);

export type Nudge = z.infer<typeof NudgeSchema>;

export const SolutionSchema = z.strictObject({
  culprit: NpcIdSchema,
  /** The facts the player must hold, as well as naming the culprit, for the mystery to count as solved. */
  requiredFactIds: z.array(FactIdSchema).min(1),
});

export type Solution = z.infer<typeof SolutionSchema>;

export const MysterySeedSchema = z
  .strictObject({
    id: slug,
    title: z.string().trim().min(1).max(80),
    /** The situation in a few sentences, as the game would set it up. Never shown to a model as truth. */
    premise: text,
    facts: z.array(FactSchema).min(1),
    secrets: z.array(
      z.strictObject({ npc: NpcIdSchema, factId: FactIdSchema, secrecy: SecrecySchema }),
    ),
    /** Who holds which fact at the start (source `seed`, believed). */
    initialKnowledge: z.array(z.strictObject({ actor: ActorIdSchema, factId: FactIdSchema })),
    /** Where objects are at the start, replacing the content's starting places for the objects named. */
    placements: z.record(ObjectIdSchema, PlacementSchema),
    /** Object properties set at the start (the relic `hidden`), from the closed vocabulary. */
    properties: z.array(PropertyChangeSchema).optional(),
    /** Goals a villager keeps whatever reflection decides (pinned, spec 135). */
    pinnedGoals: z.record(NpcIdSchema, z.array(z.string().trim().min(1)).max(GOALS_MAX)),
    /** A line added to a villager's persona while this mystery runs (spec 175), such as what weighs on them. */
    personaNotes: z.record(NpcIdSchema, text).optional(),
    solution: SolutionSchema,
    timeline: z.array(TimelineEventSchema),
    nudges: z.array(NudgeSchema).optional(),
  })
  .superRefine((seed, ctx) => {
    const facts = new Map(seed.facts.map((fact) => [fact.id, fact]));
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    if (facts.size !== seed.facts.length) issue(["facts"], "fact ids must be unique");
    const known = (path: (string | number)[], id: FactId) => {
      if (!facts.has(id)) issue(path, `${id} is not one of this seed's facts`);
    };
    seed.facts.forEach((fact, i) =>
      (fact.contradicts ?? []).forEach((id, j) => known(["facts", i, "contradicts", j], id)),
    );
    seed.secrets.forEach((secret, i) => known(["secrets", i, "factId"], secret.factId));
    seed.initialKnowledge.forEach((entry, i) =>
      known(["initialKnowledge", i, "factId"], entry.factId),
    );
    seed.solution.requiredFactIds.forEach((id, i) => {
      known(["solution", "requiredFactIds", i], id);
      const fact = facts.get(id);
      if (fact && (!fact.truth || !fact.clue)) {
        issue(["solution", "requiredFactIds", i], `${id} must be a true clue fact`);
      }
    });
    seed.timeline.forEach((event, i) =>
      (event.teaches ?? []).forEach((id, j) => known(["timeline", i, "teaches", j], id)),
    );
    if (new Set(seed.timeline.map((event) => event.id)).size !== seed.timeline.length) {
      issue(["timeline"], "timeline ids must be unique");
    }
    (seed.nudges ?? []).forEach((nudge, i) => known(["nudges", i, "factId"], nudge.factId));
  });

export type MysterySeed = z.infer<typeof MysterySeedSchema>;

// --- in the world -----------------------------------------------------------------------------------------------------

/** How a run ended (spec 183). */
export const OUTCOMES = ["solved", "wrong", "abandoned"] as const;
export type Outcome = (typeof OUTCOMES)[number];

/** What an accusation came to (spec 181). `suspected`: the right person, without enough to show it. */
export const ACCUSATION_RESULTS = ["solved", "suspected", "wrong"] as const;
export type AccusationResult = (typeof ACCUSATION_RESULTS)[number];

/** How far the player had got on a day: required facts held, out of all of them (spec 178). */
export interface DailyProgress {
  readonly day: number;
  readonly known: number;
  readonly total: number;
}

/** A nudge the director made (spec 180), logged so there is at most one a day. */
export interface NudgeRecord {
  readonly day: number;
  readonly time: GameTime;
  readonly nudge: Nudge;
}

/** A goal the director pinned for one day (an `approach` nudge); it is unpinned when the day is over. */
export interface DirectorPin {
  readonly npc: NpcId;
  readonly goal: string;
  readonly day: number;
}

/** The running mystery, kept in the world once a seed is applied. */
export interface MysteryState {
  readonly seedId: string;
  readonly title: string;
  readonly premise: string;
  readonly solution: Solution;
  readonly timeline: readonly TimelineEvent[];
  /** Ids of the timeline events that have happened (each happens once). */
  readonly timelineDone: readonly string[];
  readonly nudges: readonly Nudge[];
  readonly nudgeLog: readonly NudgeRecord[];
  readonly directorPins: readonly DirectorPin[];
  readonly personaNotes: Readonly<Partial<Record<NpcId, string>>>;
  /** The player's progress at the end of each day so far, oldest first; today's entry is kept up to date. */
  readonly progress: readonly DailyProgress[];
}
