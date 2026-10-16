// What a guide's "Walkthrough & quiz" tab holds: a few steps that follow one example through the code, each naming
// the functions doing the work (so the tab can light them up on a little graph), and a few questions to check you
// followed it. The example runs the real code when the tab opens (`run`), so what a step shows is what the code
// really does; a test runs every walkthrough and checks every function it names still exists. The Animated tab plays
// the same steps: the village map from each step's `world`, and the code flow from the functions it names.

import type { WorldState } from "@sim/world";

export interface WalkStep {
  readonly title: string;
  /** What happens at this step, in a sentence or three. */
  readonly text: string;
  /** The functions doing the work, as "path#name" (they light up on the graph). */
  readonly code?: readonly string[];
  /** Real output at this step (a value, an event, a prompt), shown as it was. */
  readonly show?: string;
  /** The world after this step, for the Animated tab's village map (left out when the village doesn't change). */
  readonly world?: WorldState;
}

export interface Question {
  readonly q: string;
  readonly options: readonly string[];
  /** Index of the right option. */
  readonly answer: number;
  /** Why it's right, shown after answering. */
  readonly why: string;
}

export interface Walkthrough {
  /** One line on what the example is. */
  readonly intro: string;
  /** Runs the example on the real code and returns its steps (4 to 8). */
  readonly run: () => readonly WalkStep[] | Promise<readonly WalkStep[]>;
  /** 2 or 3 questions. */
  readonly questions: readonly Question[];
}

/** Walkthroughs by guide path, relative to guides/ ("02-world-model/02-clock.md"). */
export type Walkthroughs = Readonly<Record<string, Walkthrough>>;
