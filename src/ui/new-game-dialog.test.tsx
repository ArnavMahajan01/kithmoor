// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { NewGameDialog } from "./new-game-dialog";
import { ui } from "./state";
import { mount, type Mounted } from "./test-utils";
vi.mock("@bridge/new-game", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@bridge/new-game")>()),
  randomGameSeed: () => 123456,
}));
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
});
it("shows a generated seed, rejects bad edits and submits the selected seed only after confirmation", async () => {
  const newGame = vi.fn();
  ui.gameActions.value = { newGame, title: vi.fn() };
  ui.newGameOpen.value = true;
  mounted = await mount(<NewGameDialog />);
  const input = mounted.container.querySelector<HTMLInputElement>(
    'input[aria-label="World seed"]',
  )!;
  expect(input.value).toBe("123456");
  const change = async (value: string) =>
    mounted!.act(() => {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  const submit = async () =>
    mounted!.act(() => {
      mounted!.container
        .querySelector("form")!
        .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
  await change("4294967296");
  await submit();
  expect(newGame).not.toHaveBeenCalled();
  expect(mounted.container.querySelector('[role="alert"]')?.textContent).toContain("whole number");
  await change("42");
  await submit();
  expect(newGame).toHaveBeenCalledWith(42);
  expect(ui.newGameOpen.value).toBe(false);
});
it("cancels without replacing an investigation", async () => {
  const newGame = vi.fn();
  ui.gameActions.value = { newGame, title: vi.fn() };
  ui.newGameOpen.value = true;
  mounted = await mount(<NewGameDialog />);
  await mounted.act(() => {
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")]
      .find((button) => button.textContent === "Cancel")!
      .click();
  });
  expect(ui.newGameOpen.value).toBe(false);
  expect(newGame).not.toHaveBeenCalled();
});
