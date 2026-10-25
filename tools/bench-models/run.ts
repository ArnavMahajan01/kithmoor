import { z } from "zod";
import fixtures from "../fixtures/benchmark-decisions.json";
import { createCast } from "@minds/cast";
import { decide } from "@minds/decide/decide";
import { STARTER_NPCS } from "@content/npcs";
import { startingWorld } from "@bridge/starting-world";
import { idSchema } from "@shared/id-schemas";
import type { Brain, ThinkRequest, ThinkResult } from "@brain/types";

const CasesSchema = z
  .array(
    z.strictObject({
      id: z.string().min(1),
      npcId: idSchema("npc"),
      location: idSchema("loc"),
      minute: z.number().int().min(0).max(1439),
      energy: z.number().min(0).max(100),
      hunger: z.number().min(0).max(100),
    }),
  )
  .length(20);
export const BENCHMARK_CASES = CasesSchema.parse(fixtures);
const cast = createCast(STARTER_NPCS);
export interface ModelBenchmark {
  readonly model: string;
  readonly available: boolean;
  readonly error: string | null;
  readonly cases: readonly {
    readonly caseId: string;
    readonly valid: boolean;
    readonly latencyMs: number;
    readonly attempts: number | null;
    readonly error: string | null;
  }[];
}

/** The same twenty fixed decision contexts for every model. Measures adapter validity, with no behavior/quality score. */
export async function benchmarkModel(
  model: string,
  brain: Brain,
  now: () => number = () => performance.now(),
): Promise<ModelBenchmark> {
  const cases: ModelBenchmark["cases"][number][] = [];
  for (const fixture of BENCHMARK_CASES) {
    const base = startingWorld(42, "stolen-relic");
    const npc = base.npcs[fixture.npcId];
    if (!npc || !base.graph.locations[fixture.location])
      throw new Error(`Invalid benchmark fixture ${fixture.id}`);
    const world = {
      ...base,
      time: { day: 1, minute: fixture.minute },
      npcs: {
        ...base.npcs,
        [fixture.npcId]: {
          ...npc,
          location: fixture.location,
          energy: fixture.energy,
          hunger: fixture.hunger,
        },
      },
    };
    const traced: Brain = {
      async think<T>(request: ThinkRequest<T>): Promise<ThinkResult<T>> {
        const start = now();
        const result = await brain.think({
          ...request,
          temperature: 0,
          signal: AbortSignal.timeout(90_000),
        });
        cases.push({
          caseId: fixture.id,
          valid: result.ok,
          latencyMs: Math.max(0, now() - start),
          attempts: result.ok ? result.value.attempts : null,
          error: result.ok ? null : result.error.kind,
        });
        return result;
      },
    };
    // Use the normal prompt path, but observe the Brain result before any safety replacement or plan application.
    await decide(world, fixture.npcId, traced, { cast });
  }
  return { model, available: true, error: null, cases };
}

export function benchmarkTable(rows: readonly ModelBenchmark[]): string {
  const lines = [
    "Model | Valid (<=2 tries) | First try | Mean ms | P50 ms | P95 ms",
    "--- | --- | --- | --- | --- | ---",
  ];
  for (const row of rows) {
    if (!row.available) {
      lines.push(`${row.model} | unavailable | — | — | — | — (${row.error})`);
      continue;
    }
    const values = row.cases.map((entry) => entry.latencyMs).sort((a, b) => a - b);
    const valid = row.cases.filter((entry) => entry.valid).length;
    const first = row.cases.filter((entry) => entry.valid && entry.attempts === 1).length;
    const percentile = (p: number) =>
      Math.round(values[Math.max(0, Math.ceil(values.length * p) - 1)] ?? 0);
    const mean = Math.round(
      values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length),
    );
    lines.push(
      `${row.model} | ${valid}/${row.cases.length} (${Math.round((100 * valid) / Math.max(1, row.cases.length))}%) | ${first}/${row.cases.length} | ${mean} | ${percentile(0.5)} | ${percentile(0.95)}`,
    );
  }
  return lines.join("\n");
}
