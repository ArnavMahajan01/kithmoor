import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
import type { StartOptions } from "./sim-client";
export const GameSeedSchema = z.number().int().min(0).max(0xffff_ffff);
export const NEW_GAME_MYSTERY = "stolen-relic";
/** The seed is chosen outside the sim. This only reads browser cryptographic randomness. */
export function randomGameSeed(): number {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]!;
}
export function parseGameSeed(text: string): Result<number, string> {
  if (!/^\d+$/.test(text.trim())) return err("Use a whole number from 0 to 4294967295.");
  const value = GameSeedSchema.safeParse(Number(text));
  return value.success ? ok(value.data) : err("Use a whole number from 0 to 4294967295.");
}
/** One mystery is offered for now. No world is created until these checked options reach the worker. */
export function newGameOptions(seed: number): StartOptions {
  return { seed: GameSeedSchema.parse(seed), mystery: NEW_GAME_MYSTERY };
}
