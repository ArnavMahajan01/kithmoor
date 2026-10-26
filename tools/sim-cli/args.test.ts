import { describe, expect, it } from "vitest";
import { parseSimArgs } from "./args";

describe("parseSimArgs (spec 186)", () => {
  it("defaults to one day, seed 42, the stolen relic, runs/, and the brain from the environment", () => {
    expect(parseSimArgs([])).toEqual({
      ok: true,
      value: {
        cast: "full",
        days: 1,
        seed: 42,
        mystery: "stolen-relic",
        out: "runs",
        interactive: false,
        quiet: false,
        help: false,
      },
    });
  });

  it("reads every option", () => {
    const parsed = parseSimArgs([
      "--days",
      "3",
      "--seed",
      "7",
      "--brain",
      "mock",
      "--mystery",
      "none",
      "--out",
      "tmp/runs",
      "--player-script",
      "script.json",
      "--quiet",
    ]);
    expect(parsed).toMatchObject({
      ok: true,
      value: {
        days: 3,
        seed: 7,
        brain: "mock",
        mystery: "none",
        out: "tmp/runs",
        playerScript: "script.json",
        quiet: true,
      },
    });
  });

  it("rejects bad values with a readable message", () => {
    for (const argv of [
      ["--days", "0"],
      ["--days", "two"],
      ["--seed", "1.5"],
      ["--brain", "gpt"],
      ["--mystery", "the-lost-cat"],
      ["--nonsense"],
    ]) {
      const parsed = parseSimArgs(argv);
      expect(parsed.ok, argv.join(" ")).toBe(false);
    }
  });

  it("won't mix a scripted player with typing, or either with a replay", () => {
    expect(parseSimArgs(["--interactive", "--player-script", "a.json"]).ok).toBe(false);
    expect(parseSimArgs(["--replay", "runs/x", "--interactive"]).ok).toBe(false);
    expect(parseSimArgs(["--replay", "runs/x"])).toMatchObject({
      ok: true,
      value: { replay: "runs/x" },
    });
  });
});

it("selects the preserved starter cast explicitly and rejects unknown casts", () => {
  expect(parseSimArgs(["--cast", "starter"])).toMatchObject({
    ok: true,
    value: { cast: "starter" },
  });
  expect(parseSimArgs(["--cast", "many"]).ok).toBe(false);
});
