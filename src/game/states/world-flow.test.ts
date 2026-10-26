import { expect, it, vi } from "vitest";
import type { GameFlowActions } from "@bridge/game-flow";
import { testGame } from "../test-context";
import { createWorldState } from "./world-state";
it("pauses a fresh run for its public premise and resumes only when the intro is dismissed", async () => {
  const game = testGame(),
    setArrivalIntro = vi.fn();
  let actions: GameFlowActions | null = null;
  const world = createWorldState({
    ...game.context,
    startAtTitle: true,
    ui: {
      setArrivalIntro,
      setGameActions: (value) => {
        actions = value;
      },
      setSimClient: vi.fn(),
      inputBlocked: () => false,
    },
  });
  try {
    await world.enter();
    expect(setArrivalIntro).toHaveBeenLastCalledWith(expect.stringContaining("saint's relic"));
    expect(world.services?.latest?.paused).toBe(true);
    const current = actions as GameFlowActions | null;
    current?.finishIntro?.();
    expect(setArrivalIntro).toHaveBeenLastCalledWith(null);
    expect(world.services?.latest?.paused).toBe(false);
    const count = setArrivalIntro.mock.calls.length;
    world.exit();
    current?.finishIntro?.();
    expect(setArrivalIntro.mock.calls.length).toBe(count + 1);
  } finally {
    world.exit();
    game.dispose();
  }
});
it("does not repeat the premise when continuing an existing saved run", async () => {
  const game = testGame(),
    setArrivalIntro = vi.fn(),
    load = vi.fn(() => Promise.resolve());
  const world = createWorldState({
    ...game.context,
    startAtTitle: true,
    pendingLoad: "manual-1",
    createSimClient: () => ({ ...game.context.createSimClient(), load }),
    ui: {
      setArrivalIntro,
      setGameActions: vi.fn(),
      setSimClient: vi.fn(),
      inputBlocked: () => false,
    },
  });
  try {
    await world.enter();
    expect(load).toHaveBeenCalledWith("manual-1");
    expect(setArrivalIntro).not.toHaveBeenCalled();
    expect(world.services?.latest?.paused).toBe(false);
  } finally {
    world.exit();
    game.dispose();
  }
});
