import { describe, expect, expectTypeOf, it } from "vitest";
import { err, isOk, mapResult, ok, type Result } from "./result";

const parsePositive = (n: number): Result<number, string> => (n > 0 ? ok(n) : err("not positive"));

describe("Result", () => {
  it("ok() and err() build the two variants", () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err("bad")).toEqual({ ok: false, error: "bad" });
  });

  it("isOk() narrows to the success variant", () => {
    const result = parsePositive(3);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) expectTypeOf(result.value).toEqualTypeOf<number>();
    expect(isOk(parsePositive(-1))).toBe(false);
  });

  it("mapResult() transforms successes and passes errors through", () => {
    expect(mapResult(parsePositive(2), (n) => n * 10)).toEqual({ ok: true, value: 20 });
    expect(mapResult(parsePositive(0), (n) => n * 10)).toEqual({
      ok: false,
      error: "not positive",
    });
  });

  it("mapResult() keeps the types", () => {
    const mapped = mapResult(parsePositive(2), (n) => String(n));
    expectTypeOf(mapped).toEqualTypeOf<Result<string, string>>();
  });
});
