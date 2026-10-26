import { expect, it } from "vitest";
import { newGameOptions, parseGameSeed } from "./new-game";
import { startingWorld } from "./starting-world";
import { hashWorld } from "@sim/hash";
it("validates editable unsigned seeds and starts the same full mystery world from the same seed", () => {
  for (const value of ["", "1.2", "-1", "4294967296", "seed"])
    expect(parseGameSeed(value).ok, value).toBe(false);
  expect(parseGameSeed("0")).toEqual({ ok: true, value: 0 });
  expect(parseGameSeed("4294967295")).toEqual({ ok: true, value: 4294967295 });
  const start = newGameOptions(42);
  expect(start.mystery).toBe("stolen-relic");
  expect(hashWorld(startingWorld(start.seed, start.mystery))).toBe(
    hashWorld(startingWorld(42, "stolen-relic")),
  );
  expect(hashWorld(startingWorld(start.seed, start.mystery))).not.toBe(
    hashWorld(startingWorld(43, "stolen-relic")),
  );
});
