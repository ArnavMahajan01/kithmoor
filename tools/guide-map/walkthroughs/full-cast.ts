import {
  ALL_LOCATIONS,
  ALL_LOCATION_EDGES,
  SQUARE,
  MARKET_STALL,
  starterLocations,
} from "@content/locations";
import { buildLocationGraph } from "@sim/locations";
import type { Walkthroughs } from "./types";
export const FULL_CAST: Walkthroughs = {
  "30-full-cast/00-overview.md": {
    intro:
      "Add six named places without putting coordinates or a new movement rule into the simulation.",
    run() {
      const graph = buildLocationGraph(ALL_LOCATIONS, ALL_LOCATION_EDGES);
      if (!graph.ok) throw Error(graph.error.join("\n"));
      const broken = buildLocationGraph(ALL_LOCATIONS, [
        ...ALL_LOCATION_EDGES,
        { from: SQUARE, to: SQUARE, minutes: 5 },
      ]);
      return [
        {
          title: "Keep the original village",
          text: "The starter graph still supplies ten places. The larger content set composes six more without replacing their IDs.",
          code: ["src/sim/locations.ts#buildLocationGraph"],
          show: JSON.stringify({ starter: starterLocations.length, full: ALL_LOCATIONS.length }),
        },
        {
          title: "Give each place a meaning",
          text: "Descriptions, aliases and indoor flags belong to content. Their3D positions are a later map step.",
          code: ["src/sim/locations.ts#buildLocationGraph"],
          show: JSON.stringify(
            ALL_LOCATIONS.slice(10).map((place) => ({ id: place.id, indoors: place.indoors })),
          ),
        },
        {
          title: "One path works in both directions",
          text: "The graph builder adds a reverse path with the same cost. The market joins both green and tavern.",
          code: ["src/sim/locations.ts#buildLocationGraph"],
          show: JSON.stringify(graph.value.neighbors[MARKET_STALL]),
        },
        {
          title: "Reject a broken graph",
          text: "A path from the square to itself is rejected before a world is built.",
          code: ["src/sim/locations.ts#buildLocationGraph"],
          show: JSON.stringify(broken),
        },
      ];
    },
    questions: [
      {
        q: "Where do the new homes'3D positions belong?",
        options: ["The map layout", "The pure location graph", "The NPC prompt"],
        answer: 0,
        why: "Simulation places are named IDs and paths, without coordinates.",
      },
      {
        q: "Must a content path be listed twice?",
        options: [
          "Yes, once per direction",
          "No, the graph builder supplies both directions",
          "Only if a model asks",
        ],
        answer: 1,
        why: "One checked edge creates two neighbors with the same travel time.",
      },
    ],
  },
};
