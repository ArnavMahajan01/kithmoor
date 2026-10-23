import { startingWorld } from "@bridge/starting-world";
import { buildRenderSnapshot } from "@bridge/render-snapshot";
import { objectId } from "@shared/ids";
import { applyPlayerCommand } from "@sim/player/commands";
import { tick } from "@sim/scheduler";
import type { Walkthroughs, WalkStep } from "./types";

export const INVENTORY: Walkthroughs = {
  "21-inventory/00-overview.md": {
    intro:
      "A rope moves from the ground into the player's snapshot and back again, using the real simulation commands.",
    run() {
      const rope = objectId("obj:rope");
      let world = startingWorld(42, "stolen-relic");
      world = {
        ...world,
        placements: { ...world.placements, [rope]: { at: world.player.location } },
      };
      const steps: WalkStep[] = [];
      const show = (title: string, text: string) => {
        const snapshot = buildRenderSnapshot(world, { speed: 1, paused: false });
        steps.push({
          title,
          text,
          code: ["src/bridge/render-snapshot.ts#buildRenderSnapshot"],
          show: JSON.stringify({
            placement: world.placements[rope],
            inventory: snapshot.player.inventory,
          }),
          world,
        });
      };
      show(
        "On the ground",
        "The rope starts in the player's location. The UI has no independent copy of its ownership.",
      );
      world = applyPlayerCommand(world, { type: "pick_up", objectId: rope }).world;
      show(
        "Pick up",
        "A normal player command puts the rope in the player's hands. The snapshot now includes its id.",
      );
      world = tick(world, 2);
      show(
        "The action finishes",
        "Simulation time clears the player's busy action before the next command.",
      );
      world = applyPlayerCommand(world, { type: "drop", objectId: rope }).world;
      show("Drop", "Dropping without into places the rope on the ground at the player's location.");
      return steps;
    },
    questions: [
      {
        q: "What decides which items the satchel shows?",
        options: ["The latest snapshot", "A second UI inventory", "The highlighted world mesh"],
        answer: 0,
        why: "The sim owns placements; the UI only displays them.",
      },
      {
        q: "What changes a drop into container placement?",
        options: ["An into container id", "Dragging the icon", "Changing the item name"],
        answer: 0,
        why: "The existing drop command accepts into; drag and drop is outside this phase.",
      },
    ],
  },
};
