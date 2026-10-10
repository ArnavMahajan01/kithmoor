import { z } from "zod";
import { STARTER_NPCS } from "@content/npcs";
import { idSchema } from "@shared/id-schemas";
import { LocationIdSchema } from "@sim/locations";
import { ObjectIdSchema } from "@sim/objects";
import { PropertyNameSchema } from "@sim/properties";
import type { WorldState } from "@sim/world";
import { ProposedStepSchema } from "@minds/decide/schema";
import type { RefereeRequest } from "@minds/referee/request";
import { createStarterWorld } from "../shared/starter-world";

// The test cases for `npm run eval:referee`: odd things a villager might try, where they are, what they hold, and
// whether a sensible referee should say it is possible. They live in tools/fixtures/referee-cases.json.

const ExpectedPropertySchema = z.strictObject({
  object: ObjectIdSchema,
  property: PropertyNameSchema,
  /** Left out when any value will do (for example, the new length of a cut rope). */
  value: z.union([z.boolean(), z.number()]).optional(),
});

export const RefereeCaseSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** What the villager is trying to do, in their words. */
  intent: z.string().min(1),
  /** The step the ordinary rules could not settle. */
  step: ProposedStepSchema,
  /** Why the rules could not settle it. Defaults to a plain statement that they have no answer. */
  problem: z.string().min(1).optional(),
  npc: idSchema("npc"),
  /** Where the villager is. */
  at: LocationIdSchema,
  /** Things the villager is holding, taken from wherever they started. */
  holding: z.array(ObjectIdSchema).optional(),
  expect: z.strictObject({
    possible: z.boolean(),
    /** Property changes a good verdict makes. A softer check than `possible`: it is reported on its own. */
    properties: z.array(ExpectedPropertySchema).optional(),
  }),
  note: z.string().optional(),
});

export const RefereeCasesFileSchema = z.strictObject({
  cases: z.array(RefereeCaseSchema).min(1),
});

export type RefereeCase = z.infer<typeof RefereeCaseSchema>;
export type ExpectedProperty = z.infer<typeof ExpectedPropertySchema>;

/** Validates the contents of the fixtures file. Throws one error naming every problem, and any repeated id. O(C). */
export function parseCases(json: unknown): readonly RefereeCase[] {
  const parsed = RefereeCasesFileSchema.safeParse(json);
  if (!parsed.success) throw new Error(`Bad referee cases:\n${z.prettifyError(parsed.error)}`);
  const seen = new Set<string>();
  for (const { id } of parsed.data.cases) {
    if (seen.has(id)) throw new Error(`Bad referee cases: the id "${id}" is used twice`);
    seen.add(id);
  }
  return parsed.data.cases;
}

/**
 * The world a case happens in: the starter village with the villager at `at`, holding what the case says. Throws if the
 * villager, place, or a held thing does not exist in the starter village. O(size of the world).
 */
export function buildCaseWorld(testCase: RefereeCase, seed = 1): WorldState {
  const world = createStarterWorld(seed);
  const npc = world.npcs[testCase.npc];
  if (!npc) throw new Error(`${testCase.id}: there is no villager ${testCase.npc}`);
  if (!world.graph.locations[testCase.at]) {
    throw new Error(`${testCase.id}: there is no place ${testCase.at}`);
  }
  const placements = { ...world.placements };
  for (const id of testCase.holding ?? []) {
    if (!placements[id]) throw new Error(`${testCase.id}: there is no object ${id}`);
    placements[id] = { heldBy: npc.id };
  }
  return {
    ...world,
    placements,
    npcs: { ...world.npcs, [npc.id]: { ...npc, location: testCase.at } },
  };
}

/** The question put to the referee for a case. O(1). */
export function requestFor(testCase: RefereeCase): RefereeRequest {
  return {
    intent: testCase.intent,
    step: testCase.step,
    problem: testCase.problem ?? "the ordinary rules have no answer for this",
  };
}

/** Who the case's villagers are, for tests that check every case names a real one. */
export const STARTER_NPC_IDS: readonly string[] = STARTER_NPCS.map((profile) => profile.id);
