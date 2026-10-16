import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseSimArgs, type SimArgs } from "./args";
import { simulate, type CliIo } from "./cli";
import { lineReader } from "./interactive";
import { readConfig, readReport } from "./run-dir";

const env: CliIo["env"] = { BRAIN_PROVIDER: "mock", OLLAMA_URL: "http://localhost:11434" };

function args(...argv: string[]): SimArgs {
  const parsed = parseSimArgs(argv);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.value;
}

/** Typed lines as the stream a readline interface gives. */
function asLines(lines: readonly string[]): AsyncIterable<string> {
  return {
    [Symbol.asyncIterator]: () => {
      let i = 0;
      return {
        next: () =>
          Promise.resolve(
            i < lines.length
              ? { done: false as const, value: lines[i++] ?? "" }
              : { done: true as const, value: undefined },
          ),
      };
    },
  };
}

function io(lines: string[], extra: Partial<CliIo> = {}): CliIo {
  return { print: (text) => lines.push(text), env, color: false, ...extra };
}

describe("npm run sim (specs 186, 187, 188, 193)", () => {
  it("writes the run's folder with every file", async () => {
    const out = mkdtempSync(join(tmpdir(), "kithmoor-sim-"));
    const printed: string[] = [];
    const result = await simulate(args("--days", "1", "--seed", "42", "--out", out), io(printed));
    expect(result.code).toBe(0);
    const dir = result.runDir ?? "";
    expect(readdirSync(dir).sort()).toEqual([
      "calls.jsonl",
      "config.json",
      "events.jsonl",
      "player.json",
      "report.json",
      "transcript.txt",
    ]);
    expect(dir).toMatch(/\d{4}-\d{2}-\d{2}-42-[0-9a-f]{6}$/);
    expect(readConfig(dir)).toMatchObject({
      ok: true,
      value: { seed: 42, days: 1, brain: "mock" },
    });
    expect(readReport(dir)).toMatchObject({ ok: true });
    const transcript = readFileSync(join(dir, "transcript.txt"), "utf8");
    expect(transcript).toContain("═══ Day 1 summary ═══");
    expect(transcript).not.toContain("\x1b["); // plain text, no colour
    expect(readFileSync(join(dir, "events.jsonl"), "utf8").split("\n").length).toBeGreaterThan(50);
    expect(printed.some((line) => line.includes("thought"))).toBe(true);
  });

  it("--quiet prints only the day summaries (and the run's first and last lines)", async () => {
    const out = mkdtempSync(join(tmpdir(), "kithmoor-sim-"));
    const printed: string[] = [];
    await simulate(args("--days", "2", "--quiet", "--out", out), io(printed));
    const body = printed.slice(1, -2);
    expect(body.every((line) => line.startsWith("═══") || line.startsWith("  "))).toBe(true);
    expect(body.filter((line) => line.startsWith("═══"))).toHaveLength(2);
  });

  it("replays a scripted run and finds the same world hash", async () => {
    const out = mkdtempSync(join(tmpdir(), "kithmoor-sim-"));
    const first = await simulate(
      args(
        "--days",
        "3",
        "--seed",
        "5",
        "--quiet",
        "--out",
        out,
        "--player-script",
        "tools/fixtures/player-ask-everyone.json",
      ),
      io([]),
    );
    const printed: string[] = [];
    const replay = await simulate(
      args("--replay", first.runDir ?? "", "--quiet", "--out", out),
      io(printed),
    );
    expect(replay.code).toBe(0);
    expect(replay.report?.finalHash).toBe(first.report?.finalHash);
    expect(printed.some((line) => line.startsWith("Replay matches"))).toBe(true);
  });

  it("fails clearly on a missing script or run folder", async () => {
    const printed: string[] = [];
    const missing = await simulate(args("--player-script", "nope.json"), io(printed));
    expect(missing.code).toBe(1);
    expect(printed[0]).toMatch(/nope\.json/);
    const noRun = await simulate(args("--replay", "runs/does-not-exist"), io([]));
    expect(noRun.code).toBe(1);
  });

  it("refuses a provider the harness can't use", async () => {
    const printed: string[] = [];
    const result = await simulate(
      args(),
      io(printed, { env: { ...env, BRAIN_PROVIDER: "cloud" } }),
    );
    expect(result.code).toBe(1);
    expect(printed[0]).toMatch(/cloud/);
  });

  it("plays interactively from typed lines, and the run can be replayed (spec 192)", async () => {
    const out = mkdtempSync(join(tmpdir(), "kithmoor-sim-"));
    const typed = ["look", "go river", "wait 120", "say Hello?", "journal", "accuse tom", "quit"];
    const printed: string[] = [];
    const result = await simulate(
      args("--interactive", "--days", "2", "--out", out),
      io(printed, { readLine: lineReader(asLines(typed), () => undefined) }),
    );
    expect(result.code).toBe(0);
    expect(printed.some((line) => line.includes("you are at Village Square"))).toBe(true);
    expect(printed.some((line) => line.includes("The newcomer set off for The River"))).toBe(true);
    expect(printed.some((line) => line.includes("Judged wrong"))).toBe(true);
    expect(result.report?.outcome).toBe("wrong");
    const player = JSON.parse(
      readFileSync(join(result.runDir ?? "", "player.json"), "utf8"),
    ) as unknown[];
    expect(player).toHaveLength(3);
    const replay = await simulate(
      args("--replay", result.runDir ?? "", "--quiet", "--out", out),
      io([]),
    );
    expect(replay.report?.finalHash).toBe(result.report?.finalHash);
    expect(existsSync(join(replay.runDir ?? "", "report.json"))).toBe(true);
  });
});
