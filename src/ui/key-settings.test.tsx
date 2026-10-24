// @vitest-environment happy-dom
import { afterEach, expect, it } from "vitest";
import { KeySettings } from "./key-settings";
import { settings } from "./settings";
import { DEFAULT_KEY_BINDINGS } from "@bridge/key-bindings";
import { key, mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  settings.update({ keyBindings: DEFAULT_KEY_BINDINGS });
});
it("keeps conflicts pending, applies a new key and resets bindings", async () => {
  mounted = await mount(<KeySettings />);
  await mounted.act(() => {
    mounted!.container
      .querySelector<HTMLButtonElement>('[aria-label="Change journal key"]')!
      .click();
  });
  await mounted.act(() => {
    key(window, "w", { code: "KeyW" });
  });
  expect(settings.value.peek().keyBindings.journal).toBe("KeyJ");
  expect(mounted.container.textContent).toContain("already uses W");
  await mounted.act(() => {
    key(window, "y", { code: "KeyY" });
  });
  expect(settings.value.peek().keyBindings.journal).toBe("KeyY");
  await mounted.act(() => {
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")]
      .find((b) => b.textContent === "Reset keys")!
      .click();
  });
  expect(settings.value.peek().keyBindings).toEqual(DEFAULT_KEY_BINDINGS);
});
