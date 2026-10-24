import type { Action } from "@sim/actions/types";
import type { SimFeed } from "./sim-feed";
/** Display labels only; execution remains entirely in the simulation. */
export function describePlanStep(step: Action, feed: SimFeed): string {
  const name = (id: string) =>
    id === "player"
      ? "you"
      : (feed.people.get(id) ?? feed.places.get(id) ?? feed.things.get(id)?.name ?? id);
  switch (step.type) {
    case "move_to":
      return `Walk to ${name(step.to)}`;
    case "pick_up":
      return `Pick up ${name(step.objectId)}`;
    case "drop":
      return `Put down ${name(step.objectId)}${step.into ? ` in ${name(step.into)}` : ""}`;
    case "give":
      return `Give ${name(step.objectId)} to ${name(step.to)}`;
    case "say":
      return `Say: ${step.text}`;
    case "use":
      return `Use ${name(step.objectId)}${step.targetId ? ` with ${name(step.targetId)}` : ""}`;
    case "wait":
      return `${step.activity ?? "Wait"} (${step.minutes} minutes)`;
  }
}
