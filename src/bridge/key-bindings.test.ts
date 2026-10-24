import { expect, it } from "vitest";
import { DEFAULT_KEY_BINDINGS, KeyBindingsSchema, remapKey } from "./key-bindings";
it("rejects conflicts, reserved controls and alternate-key conflicts", () => {
  expect(KeyBindingsSchema.safeParse(DEFAULT_KEY_BINDINGS).success).toBe(true);
  for (const key of ["KeyS", "Space", "ArrowLeft", "F3", "Escape"])
    expect(remapKey(DEFAULT_KEY_BINDINGS, "moveUp", key).ok).toBe(false);
  expect(remapKey(DEFAULT_KEY_BINDINGS, "moveUp", "ArrowUp").ok).toBe(true);
  expect(remapKey(DEFAULT_KEY_BINDINGS, "journal", "KeyY")).toMatchObject({
    ok: true,
    value: { journal: "KeyY" },
  });
  expect(DEFAULT_KEY_BINDINGS.journal).toBe("KeyJ");
});
