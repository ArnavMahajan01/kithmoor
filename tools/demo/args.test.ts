import { describe, expect, it } from "vitest";
import { parseDemoArgs } from "./args";

describe("parseDemoArgs", () => {
  it("defaults to seed 42 and no help", () => {
    expect(parseDemoArgs([])).toEqual({ ok: true, value: { seed: 42, help: false } });
  });

  it("reads --seed in both spellings", () => {
    expect(parseDemoArgs(["--seed", "7"])).toEqual({ ok: true, value: { seed: 7, help: false } });
    expect(parseDemoArgs(["--seed=7"])).toEqual({ ok: true, value: { seed: 7, help: false } });
    expect(parseDemoArgs(["--seed=-3"])).toEqual({ ok: true, value: { seed: -3, help: false } });
  });

  it("asks for --seed=-3 when a negative seed would look like an option", () => {
    const result = parseDemoArgs(["--seed", "-3"]);
    expect(result).toMatchObject({ ok: false });
    expect(!result.ok && result.error).toMatch(/--seed/);
  });

  it("reads --help", () => {
    expect(parseDemoArgs(["--help"])).toEqual({ ok: true, value: { seed: 42, help: true } });
  });

  it("rejects a seed that isn't a whole number, with a readable message", () => {
    for (const seed of ["abc", "1.5"]) {
      const result = parseDemoArgs(["--seed", seed]);
      expect(result.ok).toBe(false);
      expect(!result.ok && result.error).toMatch(/seed/);
    }
  });

  it("rejects unknown options and stray arguments instead of throwing", () => {
    expect(parseDemoArgs(["--bogus"])).toMatchObject({ ok: false });
    expect(parseDemoArgs(["extra"])).toMatchObject({ ok: false });
    expect(parseDemoArgs(["--seed"])).toMatchObject({ ok: false });
  });
});
