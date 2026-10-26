import { expect, it, vi } from "vitest";
import { testGame } from "../test-context";
import type { GameFlowActions } from "@bridge/game-flow";
import { createTitleState } from "./title-state";
it("shows the static title without starting a worker and forwards a selected save or new game", () => {
  const game = testGame();
  let actions: GameFlowActions | null = null;
  const visible = vi.fn(),
    quit = vi.fn();
  try {
    const context = {
      ...game.context,
      quit,
      ui: {
        setGameActions: (value: GameFlowActions | null) => {
          actions = value;
        },
        setTitleVisible: visible,
        setSimClient: vi.fn(),
        inputBlocked: () => false,
      },
    };
    const title = createTitleState(context);
    void title.enter();
    expect(game.workers).toHaveLength(0);
    expect(visible).toHaveBeenLastCalledWith(true);
    const current = actions as GameFlowActions | null;
    current?.continueGame?.("manual-1");
    expect(context.pendingLoad).toBe("manual-1");
    expect(game.switches).toEqual(["world"]);
    current?.newGame(42);
    expect(context.start.seed).toBe(42);
    expect(context.start.mystery).toBe("stolen-relic");
    expect(context.pendingLoad).toBeUndefined();
    current?.quit?.();
    expect(quit).toHaveBeenCalledOnce();
    title.exit();
    expect(visible).toHaveBeenLastCalledWith(false);
    expect(actions).toBeNull();
  } finally {
    game.dispose();
  }
});
