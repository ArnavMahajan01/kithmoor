import { expect, it } from "vitest";
import { reducedMotion } from "./motion";
it("reads a live OS preference and permits the query to request reduction", () => {
  const os = { matches: false } as MediaQueryList;
  const read = reducedMotion("", os);
  expect(read()).toBe(false);
  Object.assign(os, { matches: true });
  expect(read()).toBe(true);
  expect(reducedMotion("?motion=reduced", { matches: false } as MediaQueryList)()).toBe(true);
});
