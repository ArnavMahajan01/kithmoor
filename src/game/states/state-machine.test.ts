import { describe, expect, it } from "vitest";
import { createLogger } from "@shared/logger";
import type { GameState, StateName } from "./game-state";
import { createStateMachine, type StateMachine } from "./state-machine";

/** States that only record what happens to them; `next` makes a state switch on from inside its enter. */
function recordingStates(next: Partial<Record<StateName, StateName>> = {}) {
  const lines: string[] = [];
  const logs: string[] = [];
  let machine: StateMachine | null = null;
  const make = (name: StateName): GameState => ({
    name,
    async enter() {
      lines.push(`enter ${name}`);
      await Promise.resolve();
      const then = next[name];
      if (then) void machine?.go(then);
      lines.push(`entered ${name}`);
    },
    exit() {
      lines.push(`exit ${name}`);
    },
  });
  const logger = createLogger("state", {
    level: "debug",
    sink: (_level, args) => logs.push(args.slice(1).join(" ")),
  });
  machine = createStateMachine(
    { boot: make("boot"), loading: make("loading"), title: make("title"), world: make("world") },
    logger,
  );
  return { machine, lines, logs };
}

describe("state machine (spec 211)", () => {
  it("runs boot → loading → world in order, each enter finishing before the next exit", async () => {
    const { machine, lines, logs } = recordingStates({ boot: "loading", loading: "world" });
    await machine.go("boot");
    await machine.go("world"); // waits behind the queued switches; world is entered again
    expect(lines.slice(0, 8)).toEqual([
      "enter boot",
      "entered boot",
      "exit boot",
      "enter loading",
      "entered loading",
      "exit loading",
      "enter world",
      "entered world",
    ]);
    expect(logs.slice(0, 5)).toEqual([
      "enter boot",
      "exit boot",
      "enter loading",
      "exit loading",
      "enter world",
    ]);
    expect(machine.current?.name).toBe("world");
  });

  it("logs a state that fails to enter and keeps working", async () => {
    const logs: string[] = [];
    const failing: GameState = {
      name: "loading",
      enter: () => Promise.reject(new Error("broken")),
      exit: () => {},
    };
    const ok = (name: StateName): GameState => ({ name, enter: () => {}, exit: () => {} });
    const machine = createStateMachine(
      { boot: ok("boot"), loading: failing, title: ok("title"), world: ok("world") },
      createLogger("state", { sink: (_level, args) => logs.push(args.slice(1).join(" ")) }),
    );
    await machine.go("loading");
    await machine.go("world");
    expect(logs.some((line) => line.startsWith("state loading failed to enter"))).toBe(true);
    expect(machine.current?.name).toBe("world");
  });

  it("stop exits the current state and ignores later switches", async () => {
    const { machine, lines } = recordingStates();
    await machine.go("title");
    machine.stop();
    await machine.go("world");
    expect(lines).toEqual(["enter title", "entered title", "exit title"]);
    expect(machine.current).toBeNull();
  });
});
