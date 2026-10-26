import { ALL_NPCS, STARTER_NPCS } from "@content/npcs";
import { FULL_CAST_RELATIONSHIPS } from "@content/relationships";
import { STOLEN_RELIC_FULL } from "@content/mysteries/stolen-relic";
import { checkSolvable } from "@sim/mystery/solvable";
import layoutData from "../../../assets/maps/village.layout.json";
import { parseLayout } from "@game/map/layout";
import {
  ALL_LOCATIONS,
  ALL_LOCATION_EDGES,
  SQUARE,
  MARKET_STALL,
  starterLocations,
} from "@content/locations";
import { ALL_OBJECTS, ALL_PLACEMENTS } from "@content/objects";
import { buildLocationGraph } from "@sim/locations";
import type { Walkthroughs } from "./types";
export const FULL_CAST: Walkthroughs = {
  "30-full-cast/00-overview.md": {
    intro:
      "Compose ten villagers, their trades and mystery witnesses while keeping simulation rules generic.",
    run() {
      const graph = buildLocationGraph(ALL_LOCATIONS, ALL_LOCATION_EDGES);
      if (!graph.ok) throw Error(graph.error.join("\n"));
      const broken = buildLocationGraph(ALL_LOCATIONS, [
        ...ALL_LOCATION_EDGES,
        { from: SQUARE, to: SQUARE, minutes: 5 },
      ]);
      const layout = parseLayout(layoutData);
      if (!layout.ok) throw Error(layout.error.join("\n"));
      return [
        {
          title: "Different villagers share the composed cast",
          text: "The expanded profiles include seven new villagers with different trades, with homes, ordinary goals and daily habits. The starter array remains three; the private sighting belongs in the mystery seed.",
          code: ["src/sim/routine.ts#currentRoutine"],
          show: JSON.stringify({
            starter: STARTER_NPCS.length,
            expanded: ALL_NPCS.map((npc) => npc.name),
            relationships: FULL_CAST_RELATIONSHIPS,
            seedProblems: checkSolvable(STOLEN_RELIC_FULL),
            arrival: STOLEN_RELIC_FULL.timeline.find((event) => event.npcId),
          }),
        },
        {
          title: "Trades have real tools",
          text: "Thirty objects compose the preserved fifteen with trade props. Herbs and market goods start inside their containers; placement and use rules stay ordinary content.",
          code: ["src/sim/objects.ts#isClosed"],
          show: JSON.stringify({
            objects: ALL_OBJECTS.length,
            placements: Object.keys(ALL_PLACEMENTS).length,
          }),
        },
        {
          title: "The areas are authored",
          text: "The current layout has sixteen named zones and all six new buildings. The legacy GLB remains preserved with its original ten zones.",
          code: ["src/game/map/layout.ts#parseLayout"],
          show: JSON.stringify({
            zones: layout.value.markers.filter((marker) => marker.kind === "zone").length,
            items: layout.value.items.length,
          }),
        },
        {
          title: "Keep the original village",
          text: "The starter graph still supplies ten places. The larger content set composes six more without replacing their IDs.",
          code: ["src/sim/locations.ts#buildLocationGraph"],
          show: JSON.stringify({ starter: starterLocations.length, full: ALL_LOCATIONS.length }),
        },
        {
          title: "Give each place a meaning",
          text: "Descriptions, aliases and indoor flags belong to content. Their 3D positions belong to the authored layout, separate from this graph.",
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
        q: "Where do the new homes' 3D positions belong?",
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
