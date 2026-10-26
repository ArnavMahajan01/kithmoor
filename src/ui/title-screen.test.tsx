// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { ui } from "./state";
import { mount, type Mounted } from "./test-utils";
import { listTitleSaves } from "@bridge/title-saves";
import { TitleScreen } from "./title-screen";
vi.mock("@bridge/title-saves", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@bridge/title-saves")>()),
  listTitleSaves: vi.fn(),
}));
let mounted: Mounted | undefined;
afterEach(() => {
  mounted?.unmount();
  ui.reset();
  vi.clearAllMocks();
});
it("starts a game and opens settings while the browser has no desktop quit action", async () => {
  vi.mocked(listTitleSaves).mockResolvedValue([]);
  const newGame = vi.fn();
  ui.gameActions.value = { newGame, title: vi.fn() };
  ui.titleVisible.value = true;
  mounted = await mount(<TitleScreen />);
  const buttons = () => [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")];
  expect(buttons().map((b) => b.textContent)).toEqual(["New Game", "Settings", "Credits"]);
  await mounted.act(() => buttons()[0]!.click());
  expect(newGame).not.toHaveBeenCalled();
  expect(ui.newGameOpen.value).toBe(true);
  await mounted.act(() => buttons()[1]!.click());
  expect(mounted.container.querySelector("[role=dialog]")?.textContent).toContain("Settings");
});
it("continues the newest valid save and only exposes Quit when a desktop host supplies it", async () => {
  vi.mocked(listTitleSaves).mockResolvedValue([
    { slot: "manual-1", status: "valid", savedAt: "2026-10-26T01:00:00.000Z", meta: null },
    { slot: "auto", status: "valid", savedAt: "2026-10-26T02:00:00.000Z", meta: null },
    { slot: "manual-2", status: "invalid", savedAt: null, meta: null },
  ]);
  const continueGame = vi.fn(),
    quit = vi.fn();
  ui.gameActions.value = { newGame: vi.fn(), title: vi.fn(), continueGame, quit };
  ui.titleVisible.value = true;
  mounted = await mount(<TitleScreen />);
  await mounted.act(async () => {
    await Promise.resolve();
  });
  const button = (text: string) =>
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")].find(
      (b) => b.textContent === text,
    )!;
  await mounted.act(() => button("Continue").click());
  expect(continueGame).toHaveBeenCalledWith("auto");
  await mounted.act(() => button("Quit").click());
  expect(quit).toHaveBeenCalledOnce();
});

it("opens credited asset and font sources without starting a run", async () => {
  vi.mocked(listTitleSaves).mockResolvedValue([]);
  const newGame = vi.fn();
  ui.gameActions.value = { newGame, title: vi.fn() };
  ui.titleVisible.value = true;
  mounted = await mount(<TitleScreen />);
  await mounted.act(() => {
    [...mounted!.container.querySelectorAll<HTMLButtonElement>("button")]
      .find((b) => b.textContent === "Credits")!
      .click();
  });
  expect(mounted.container.querySelector('[role="dialog"]')?.textContent).toContain(
    "JetBrains Mono",
  );
  expect(mounted.container.querySelectorAll(".credits-list section")).toHaveLength(23);
  expect(newGame).not.toHaveBeenCalled();
  await mounted.act(() =>
    mounted!.container.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click(),
  );
  expect(mounted.container.querySelector('[role="dialog"]')).toBeNull();
});
