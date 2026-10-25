import { locationId } from "@shared/ids";
import type { Location, LocationEdge } from "@sim/locations";

// The phase 0 village: ten places around the square, joined by paths of 5–20 minutes' walk.
// Validated against the sim schemas in src/sim/starter-locations.test.ts.

export const SQUARE = locationId("loc:square");
export const TAVERN = locationId("loc:tavern");
export const RIVER = locationId("loc:river");
export const WELL = locationId("loc:well");
export const CHAPEL = locationId("loc:chapel");
export const FARM = locationId("loc:farm");
export const FOREST_EDGE = locationId("loc:forest-edge");
export const COTTAGE_MARA = locationId("loc:cottage-mara");
export const COTTAGE_TOM = locationId("loc:cottage-tom");
export const COTTAGE_ELDA = locationId("loc:cottage-elda");

export const starterLocations: readonly Location[] = [
  {
    id: SQUARE,
    name: "Village Square",
    aliases: ["square", "the green", "village green", "town square"],
    description: "The trampled green at the heart of the village, where every path meets.",
    tags: ["public", "outdoors", "gathering"],
    indoors: false,
  },
  {
    id: TAVERN,
    name: "The Tavern",
    aliases: ["pub", "inn", "taproom"],
    description: "A low, smoky taproom off the square where villagers drink and trade gossip.",
    tags: ["public", "gathering", "food"],
    indoors: true,
  },
  {
    id: RIVER,
    name: "The River",
    aliases: ["riverbank", "the bank"],
    description: "The slow river below the village, where people fish, wash, and draw water.",
    tags: ["outdoors", "water", "fishing"],
    indoors: false,
  },
  {
    id: WELL,
    name: "The Well",
    aliases: ["the old well"],
    description:
      "The old stone well on the lane down to the river, a common place to stop and talk.",
    tags: ["public", "outdoors", "water"],
    indoors: false,
  },
  {
    id: CHAPEL,
    name: "The Chapel",
    aliases: ["church"],
    description: "A small stone chapel at the top of the square, quiet except on feast days.",
    tags: ["public", "quiet", "worship"],
    indoors: true,
  },
  {
    id: FARM,
    name: "The Farm",
    aliases: ["fields", "barn"],
    description: "Fields and a barn on the village's edge that feed most of the households.",
    tags: ["outdoors", "work", "food"],
    indoors: false,
  },
  {
    id: FOREST_EDGE,
    name: "Forest Edge",
    aliases: ["forest", "the woods", "woods"],
    description: "Where the fields give way to dark trees that villagers rarely go past.",
    tags: ["outdoors", "wild", "remote"],
    indoors: false,
  },
  {
    id: COTTAGE_MARA,
    name: "Mara's Cottage",
    aliases: ["mara's house", "mara's home"],
    description: "Mara's small thatched cottage beside the chapel, close enough to hear its bell.",
    tags: ["home", "private"],
    indoors: true,
  },
  {
    id: COTTAGE_TOM,
    name: "Tom's Cottage",
    aliases: ["tom's house", "tom's home"],
    description: "Tom's cottage on the riverbank, with fishing nets drying along its wall.",
    tags: ["home", "private"],
    indoors: true,
  },
  {
    id: COTTAGE_ELDA,
    name: "Elda's Cottage",
    aliases: ["elda's house", "elda's home"],
    description: "Elda's cottage tucked behind the tavern, with a back door into its kitchen.",
    tags: ["home", "private"],
    indoors: true,
  },
];

export const starterLocationEdges: readonly LocationEdge[] = [
  { from: SQUARE, to: TAVERN, minutes: 5 },
  { from: SQUARE, to: WELL, minutes: 5 },
  { from: SQUARE, to: CHAPEL, minutes: 8 },
  { from: SQUARE, to: FARM, minutes: 15 },
  { from: WELL, to: RIVER, minutes: 10 },
  { from: WELL, to: COTTAGE_TOM, minutes: 8 },
  { from: RIVER, to: COTTAGE_TOM, minutes: 5 },
  { from: RIVER, to: FOREST_EDGE, minutes: 12 },
  { from: FARM, to: FOREST_EDGE, minutes: 10 },
  { from: CHAPEL, to: COTTAGE_MARA, minutes: 5 },
  { from: TAVERN, to: COTTAGE_ELDA, minutes: 5 },
];

// Phase30 adds these places alongside the preserved phase0 graph. Map/runtime activation follows in365/377.
export const SMITHY = locationId("loc:smithy");
export const HERB_HUT = locationId("loc:herb-hut");
export const FARMHOUSE = locationId("loc:farmhouse");
export const COTTAGE_PIP = locationId("loc:cottage-pip");
export const COTTAGE_CASS = locationId("loc:cottage-cass");
export const MARKET_STALL = locationId("loc:market-stall");

export const ALL_LOCATIONS: readonly Location[] = [
  ...starterLocations,
  {
    id: SMITHY,
    name: "The Smithy",
    aliases: ["forge", "blacksmith", "Bram's smithy"],
    description: "Bram's soot-dark workshop opens onto the lane between the green and the fields.",
    tags: ["work", "home", "metal"],
    indoors: true,
  },
  {
    id: HERB_HUT,
    name: "The Herb Hut",
    aliases: ["herbalist", "Wren's hut", "herb garden"],
    description:
      "Bundles of drying plants hang beneath the eaves of Wren's hut at the woodland path.",
    tags: ["work", "home", "herbs"],
    indoors: true,
  },
  {
    id: FARMHOUSE,
    name: "The Farmhouse",
    aliases: ["Hollis's home", "Hollis's house"],
    description:
      "Hollis's broad farmhouse looks across the fields and their narrow drainage ditches.",
    tags: ["home", "private", "food"],
    indoors: true,
  },
  {
    id: COTTAGE_PIP,
    name: "Pip's Cottage",
    aliases: ["Pip's house", "Pip's home"],
    description: "A small cottage near the green has a muddy toy boat waiting beside the doorstep.",
    tags: ["home", "private"],
    indoors: true,
  },
  {
    id: COTTAGE_CASS,
    name: "Cass's Cottage",
    aliases: ["Cass's house", "Cass's home", "Old Cass's cottage"],
    description: "A weathered cottage above the tavern gives Cass a clear view of the busy lanes.",
    tags: ["home", "private"],
    indoors: true,
  },
  {
    id: MARKET_STALL,
    name: "The Market Stall",
    aliases: ["market", "peddler's stall", "Lune's stall"],
    description: "A sheltered pitch beside the green leaves room for a travelling peddler's cart.",
    tags: ["public", "outdoors", "trade"],
    indoors: false,
  },
];
export const ALL_LOCATION_EDGES: readonly LocationEdge[] = [
  ...starterLocationEdges,
  { from: SQUARE, to: SMITHY, minutes: 5 },
  { from: SMITHY, to: FARM, minutes: 8 },
  { from: FOREST_EDGE, to: HERB_HUT, minutes: 5 },
  { from: RIVER, to: HERB_HUT, minutes: 10 },
  { from: FARM, to: FARMHOUSE, minutes: 5 },
  { from: SQUARE, to: COTTAGE_PIP, minutes: 5 },
  { from: WELL, to: COTTAGE_PIP, minutes: 5 },
  { from: TAVERN, to: COTTAGE_CASS, minutes: 5 },
  { from: CHAPEL, to: COTTAGE_CASS, minutes: 8 },
  { from: SQUARE, to: MARKET_STALL, minutes: 5 },
  { from: TAVERN, to: MARKET_STALL, minutes: 5 },
];
