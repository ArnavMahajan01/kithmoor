// @vitest-environment happy-dom
import { signal } from "@preact/signals";
import { afterEach, expect, it } from "vitest";
import { buildRenderSnapshot } from "@bridge/render-snapshot";
import { startingWorld } from "@bridge/starting-world";
import { ControlHints } from "./control-hints";
import { settings } from "./settings";
import { SimProvider } from "./sim-context";
import type { SimFeed } from "./sim-feed";
import { ui } from "./state";
import { mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
  settings.reset();
});
it("shows a nonblocking movement hint once, then keeps it dismissed across remounts", async () => {
  settings.reset();
  const snapshot = signal(
    buildRenderSnapshot(startingWorld(42, null, "starter"), { speed: 1, paused: false }),
  );
  const feed = { snapshot } as unknown as SimFeed;
  const tree = () => (
    <SimProvider feed={feed}>
      <ControlHints />
    </SimProvider>
  );
  mounted = await mount(tree());
  await mounted.act(async () => {
    await Promise.resolve();
  });
  expect(mounted.container.textContent).toContain("Getting around");
  expect(settings.value.peek().seenHints).toContain("movement");
  expect(ui.inputBlocked()).toBe(false);
  await mounted.act(() => {
    snapshot.value = { ...snapshot.value, paused: true };
  });
  expect(mounted.container.querySelector('[aria-label="Control hint"]')).toBeNull();
  await mounted.act(() => {
    snapshot.value = { ...snapshot.value, paused: false };
  });
  expect(mounted.container.textContent).toContain("Getting around");
  expect(settings.value.peek().seenHints).toEqual(["movement"]);
  await mounted.act(() => {
    mounted!.container
      .querySelector<HTMLButtonElement>('button[aria-label="Dismiss control hint"]')!
      .click();
  });
  expect(mounted.container.querySelector('[aria-label="Control hint"]')).toBeNull();
  mounted.unmount();
  mounted = await mount(tree());
  await mounted.act(async () => {
    await Promise.resolve();
  });
  expect(mounted.container.textContent).not.toContain("Getting around");
});
