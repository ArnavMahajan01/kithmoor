import type { Logger } from "@shared/logger";
import type { GameState, StateName } from "./game-state";

// Switches between the named game states (spec 211), one at a time: the current state exits before the next enters.
// A state may ask to switch from inside its own `enter` (boot goes straight on to loading); that request waits until
// the running switch has finished, so states never enter or exit out of order.

export interface StateMachine {
  /** The state that is entered (or entering), or null before the first switch and after `stop`. */
  readonly current: GameState | null;
  go(name: StateName): Promise<void>;
  /** Exits the current state and refuses further switches. */
  stop(): void;
}

export function createStateMachine(
  states: Readonly<Record<StateName, GameState>>,
  logger: Logger,
): StateMachine {
  let current: GameState | null = null;
  let stopped = false;
  let queue: Promise<void> = Promise.resolve();

  async function switchTo(name: StateName): Promise<void> {
    if (stopped) return;
    if (current) {
      logger.info(`exit ${current.name}`);
      current.exit();
    }
    current = states[name];
    logger.info(`enter ${name}`);
    try {
      await current.enter();
    } catch (error) {
      logger.error(`state ${name} failed to enter:`, error);
    }
  }

  return {
    get current() {
      return current;
    },
    go(name) {
      const next = queue.then(() => switchTo(name));
      queue = next;
      return next;
    },
    stop() {
      stopped = true;
      if (current) {
        logger.info(`exit ${current.name}`);
        current.exit();
      }
      current = null;
    },
  };
}
