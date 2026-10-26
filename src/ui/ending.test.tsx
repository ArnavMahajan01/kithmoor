// @vitest-environment happy-dom
import { signal } from "@preact/signals";
import { afterEach, expect, it, vi } from "vitest";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { SimFeed } from "./sim-feed";
import { EndingScreen } from "./ending";
import { SimProvider } from "./sim-context";
import { ui } from "./state";
import { key, mount, type Mounted } from "./test-utils";
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
});
it("shows the final ending, pauses once, and sends new-game/title intents", async () => {
  const pause = vi.fn(),
    newGame = vi.fn(),
    title = vi.fn();
  const snapshot = signal({
    outcome: "wrong",
    ending: { summary: "The code-built ending.", days: 3, clues: 2, liesUncovered: 1 },
  } as RenderSnapshot);
  const feed = { snapshot, pause } as unknown as SimFeed;
  ui.gameActions.value = { newGame, title };
  mounted = await mount(
    <SimProvider feed={feed}>
      <EndingScreen />
    </SimProvider>,
  );
  expect(mounted.container.textContent).toContain("The code-built ending.");
  expect(pause).toHaveBeenCalledOnce();
  await mounted.act(() => {
    snapshot.value = { ...snapshot.value, ending: { ...snapshot.value.ending! } };
  });
  expect(pause).toHaveBeenCalledOnce();
  await mounted.act(() => {
    key(document, "Escape");
  });
  expect(mounted.container.querySelector('[role="dialog"]')).not.toBeNull();
  expect(mounted.container.querySelector('button[aria-label="Close"]')).toBeNull();
  await mounted.act(() => {
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")]
      .find((b) => b.textContent === "New Game")!
      .click();
  });
  expect(newGame).not.toHaveBeenCalled();
  expect(ui.newGameOpen.value).toBe(true);
  await mounted.act(() => {
    ui.newGameOpen.value = false;
  });
  await mounted.act(() => {
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")]
      .find((b) => b.textContent === "Title")!
      .click();
  });
  expect(title).not.toHaveBeenCalled();
  await mounted.act(() => {
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")]
      .find((b) => b.textContent === "Return without saving")!
      .click();
  });
  expect(title).toHaveBeenCalledOnce();
});
