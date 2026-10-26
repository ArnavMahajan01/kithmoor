import { keyLabel, type KeyBindings } from "@bridge/key-bindings";
import type { TutorialHintId } from "./settings";
export function controlHintText(
  id: TutorialHintId,
  keys: KeyBindings,
): { title: string; text: string } {
  switch (id) {
    case "movement":
      return {
        title: "Getting around",
        text: `Move with ${[keys.moveUp, keys.moveLeft, keys.moveDown, keys.moveRight].map(keyLabel).join(" / ")}. Arrow keys also work.`,
      };
    case "talk":
      return {
        title: "Meet a neighbour",
        text: `Stand near a villager, then press ${keyLabel(keys.talk)} to talk.`,
      };
    case "journal":
      return {
        title: "Keep track of the story",
        text: `Press ${keyLabel(keys.journal)} to review clues and rumours in your journal.`,
      };
    case "inspector":
      return {
        title: "A look at a mind",
        text: `Press ${keyLabel(keys.inspector)} for the Mind Inspector. Choose a villager to see their current thoughts.`,
      };
    case "speed":
      return {
        title: "Take your time",
        text: "Use the 1×, 2× and 4× controls to change village time, or pause to read.",
      };
  }
}
/** Only IDs whose context applies can be selected. Shown IDs stay excluded across sessions. */
export function nextControlHint(
  seen: readonly TutorialHintId[],
  context: Record<TutorialHintId, boolean>,
): TutorialHintId | null {
  const order: readonly TutorialHintId[] = ["movement", "talk", "journal", "inspector", "speed"];
  return order.find((id) => context[id] && !seen.includes(id)) ?? null;
}
