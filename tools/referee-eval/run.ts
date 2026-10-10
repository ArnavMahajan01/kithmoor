import type { Brain } from "@brain/types";
import { describeBrainError } from "@brain/index";
import { STARTER_NPCS } from "@content/npcs";
import { buildNameBook } from "@minds/decide/map-plan";
import { createCast } from "@minds/cast";
import { referee } from "@minds/referee/referee";
import type { RefereeVerdict } from "@minds/referee/schema";
import { resolveObject } from "@minds/resolve-names";
import { buildCaseWorld, requestFor, type RefereeCase } from "./cases";

// The logic behind `npm run eval:referee`: ask the referee about each case, compare with what was expected, and print a
// table and a score. It is in functions so it can be tested with a scripted brain; the tool file only reads the
// environment and prints.

export interface EvalIo {
  log(line: string): void;
}

export interface CaseResult {
  readonly id: string;
  readonly expected: boolean;
  /** The referee's answer, or null if the call failed. */
  readonly got: boolean | null;
  readonly agree: boolean;
  /** Whether the expected property changes were made; null when the case expects none or the answer was a no. */
  readonly propertiesOk: boolean | null;
  /** The referee's reason, or the error if the call failed. */
  readonly reason: string;
}

export interface EvalSummary {
  readonly results: readonly CaseResult[];
  readonly agreed: number;
  readonly total: number;
  /** 0–100. */
  readonly agreementPercent: number;
  /** Cases with expected property changes, and how many of those were met. */
  readonly propertiesMet: number;
  readonly propertiesChecked: number;
}

const cast = createCast(STARTER_NPCS);

function propertiesMet(
  testCase: RefereeCase,
  verdict: RefereeVerdict,
  names: ReturnType<typeof buildNameBook>,
): boolean {
  return (testCase.expect.properties ?? []).every((wanted) =>
    verdict.propertyChanges.some(
      (change) =>
        resolveObject(change.object, names.objects) === wanted.object &&
        change.property === wanted.property &&
        (wanted.value === undefined || change.value === wanted.value),
    ),
  );
}

/** Asks the referee about one case. Never throws because of a model failure. */
export async function runCase(
  testCase: RefereeCase,
  brain: Brain,
  signal?: AbortSignal,
): Promise<CaseResult> {
  const world = buildCaseWorld(testCase);
  const result = await referee(world, testCase.npc, requestFor(testCase), brain, {
    cast,
    priority: "background",
    signal,
  });
  if (!result.ok) {
    return {
      id: testCase.id,
      expected: testCase.expect.possible,
      got: null,
      agree: false,
      propertiesOk: null,
      reason: `error: ${describeBrainError(result.error)}`,
    };
  }
  const verdict = result.value;
  const expectsProperties = (testCase.expect.properties ?? []).length > 0;
  return {
    id: testCase.id,
    expected: testCase.expect.possible,
    got: verdict.possible,
    agree: verdict.possible === testCase.expect.possible,
    propertiesOk:
      expectsProperties && verdict.possible
        ? propertiesMet(testCase, verdict, buildNameBook(world, cast))
        : null,
    reason: verdict.reason,
  };
}

const yesNo = (value: boolean | null): string => (value === null ? "error" : value ? "yes" : "no");
const clip = (text: string, max: number): string =>
  text.length <= max ? text : `${text.slice(0, max - 1)}…`;

/** One row per case as aligned text, then a score line. O(C). */
export function formatTable(summary: EvalSummary): string[] {
  const idWidth = Math.max(4, ...summary.results.map((r) => r.id.length));
  const header = `${"case".padEnd(idWidth)}  want  got    ok  props  reason`;
  const rows = summary.results.map((r) => {
    const props = r.propertiesOk === null ? "-" : r.propertiesOk ? "ok" : "miss";
    return `${r.id.padEnd(idWidth)}  ${yesNo(r.expected).padEnd(4)}  ${yesNo(r.got).padEnd(5)}  ${(r.agree ? "✓" : "✗").padEnd(2)}  ${props.padEnd(5)}  ${clip(r.reason, 60)}`;
  });
  const lines = [
    header,
    ...rows,
    "",
    `Agreement: ${summary.agreed}/${summary.total} (${summary.agreementPercent}%)`,
  ];
  if (summary.propertiesChecked > 0) {
    lines.push(
      `Property changes: ${summary.propertiesMet}/${summary.propertiesChecked} as expected`,
    );
  }
  return lines;
}

/**
 * Runs every case, one at a time (a local model handles one question at a time anyway), prints the table, and returns
 * the summary. Time O(C) model calls.
 */
export async function runRefereeEval(
  cases: readonly RefereeCase[],
  brain: Brain,
  io: EvalIo,
  signal?: AbortSignal,
): Promise<EvalSummary> {
  const results: CaseResult[] = [];
  for (const testCase of cases) {
    results.push(await runCase(testCase, brain, signal));
  }
  const agreed = results.filter((r) => r.agree).length;
  const checked = results.filter((r) => r.propertiesOk !== null);
  const summary: EvalSummary = {
    results,
    agreed,
    total: results.length,
    agreementPercent: results.length === 0 ? 0 : Math.round((agreed / results.length) * 100),
    propertiesMet: checked.filter((r) => r.propertiesOk === true).length,
    propertiesChecked: checked.length,
  };
  for (const line of formatTable(summary)) io.log(line);
  return summary;
}
