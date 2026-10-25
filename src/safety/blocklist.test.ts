import { expect, it } from "vitest";
import { checkBlocklist, createBlocklistFilter } from "./blocklist";
it("catches case, leetspeak, spaced, punctuated and zero-width variants", async () => {
  for (const text of [
    "FUCK",
    "fuck!",
    "f u c k",
    "f.u.c.k",
    "f\u200buck",
    "ｆｕｃｋ",
    "p0rn",
    "bl0wj0b",
    "fuuuck",
    "fucking",
  ])
    expect(checkBlocklist(text).allowed, text).toBe(false);
  expect(
    await createBlocklistFilter().check("p0rn", { direction: "input", kind: "player" }),
  ).toMatchObject({ allowed: false, category: "explicit" });
});
it("keeps word boundaries and ordinary village speech", () => {
  for (const text of [
    "The grass is wet.",
    "A class at the chapel",
    "Scunthorpe",
    "The cockpit",
    "The relic is under the well.",
    "Could I borrow your rod?",
    "",
  ])
    expect(checkBlocklist(text), text).toEqual({ allowed: true });
});
