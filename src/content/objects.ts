import { objectId } from "@shared/ids";
import type { WorldObject } from "@sim/objects";
import type { Placements } from "@sim/placement";
import { CHAPEL, COTTAGE_TOM, FARM, RIVER, TAVERN, WELL } from "./locations";
import { MARA } from "./npcs/ids";

// The phase 0 objects and where each one starts. Properties come from the closed vocabulary (spec 032).
// Validated against the sim schemas in src/sim/starter-objects.test.ts.

export const RELIC = objectId("obj:relic");
export const RELIQUARY = objectId("obj:reliquary");
export const CHAPEL_KEY = objectId("obj:chapel-key");
export const FISHING_ROD = objectId("obj:fishing-rod");
export const ROPE = objectId("obj:rope");
export const BUCKET = objectId("obj:bucket");
export const LANTERN = objectId("obj:lantern");
export const BASKET = objectId("obj:basket");
export const BREAD = objectId("obj:bread");
export const ALE_MUG = objectId("obj:ale-mug");
export const KNIFE = objectId("obj:knife");
export const SHOVEL = objectId("obj:shovel");
export const RING = objectId("obj:ring");
export const CANDLE = objectId("obj:candle");
export const PRAYER_BOOK = objectId("obj:prayer-book");

export const starterObjects: readonly WorldObject[] = [
  {
    id: RELIC,
    modelKey: "item-relic",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Saint's Relic",
    aliases: ["relic", "silver charm", "charm"],
    description: "A palm-sized silver charm said to hold a bone of the chapel's saint.",
    tags: ["small", "valuable", "sacred", "mystery"],
    properties: { value: 100 },
  },
  {
    id: RELIQUARY,
    modelKey: "item-reliquary",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
      open: { node: "lid", rotation: [1.25, 0, 0] },
    },
    name: "Reliquary",
    aliases: ["chest", "altar chest"],
    description: "A heavy iron-banded chest on the chapel altar, where the relic is kept.",
    tags: ["container", "furniture", "sacred", "mystery"],
    properties: { locked: true, open: false, heavy: true },
    capacity: 2,
  },
  {
    id: CHAPEL_KEY,
    modelKey: "item-chapel-key",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Chapel Key",
    aliases: ["key", "church key"],
    description: "A long iron key that opens the reliquary.",
    tags: ["key", "small", "mystery"],
    properties: {},
  },
  {
    id: FISHING_ROD,
    modelKey: "item-fishing-rod",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Fishing Rod",
    aliases: ["rod", "fishing pole", "pole"],
    description: "A willow rod with a line of braided flax, worn smooth by use.",
    tags: ["tool", "fishing"],
    properties: { length_m: 3 },
  },
  {
    id: ROPE,
    modelKey: "item-rope",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Rope",
    description: "A coil of rough hemp rope, about three paces long.",
    tags: ["tool", "rope"],
    properties: { tieable: true, length_m: 3 },
  },
  {
    id: BUCKET,
    modelKey: "item-bucket",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Bucket",
    description: "A wooden bucket with an iron handle, dry and ready to fill.",
    tags: ["tool", "vessel"],
    properties: { wet: false, tieable: true },
  },
  {
    id: LANTERN,
    modelKey: "item-lantern",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
      lit: { colour: "#ffbf3c", intensity: 0.7, range: 3 },
    },
    name: "Lantern",
    aliases: ["lamp"],
    description: "A tin lantern with a horn window, not lit at the moment.",
    tags: ["tool", "light"],
    properties: { flammable: true, lit: false },
  },
  {
    id: BASKET,
    modelKey: "item-basket",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
      open: { node: "lid", rotation: [1.25, 0, 0] },
    },
    name: "Basket",
    description: "A woven basket with a flat lid that never quite closes.",
    tags: ["container", "household"],
    properties: {},
    capacity: 4,
  },
  {
    id: BREAD,
    modelKey: "item-bread",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Loaf of Bread",
    aliases: ["bread", "loaf"],
    description: "A round loaf, still warm from the tavern oven.",
    tags: ["food"],
    properties: { edible: true },
  },
  {
    id: ALE_MUG,
    modelKey: "item-ale-mug",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Ale Mug",
    aliases: ["mug", "ale", "tankard"],
    description: "A dented pewter mug with a sticky rim.",
    tags: ["drink", "household"],
    properties: {},
  },
  {
    id: KNIFE,
    modelKey: "item-knife",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Kitchen Knife",
    aliases: ["knife"],
    description: "A short, well-honed knife used for bread and cheese.",
    tags: ["tool", "household"],
    properties: { sharp: true },
  },
  {
    id: SHOVEL,
    modelKey: "item-shovel",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Shovel",
    aliases: ["spade"],
    description: "A farm shovel crusted with dried earth.",
    tags: ["tool", "farm", "digging"],
    properties: { dirty: true },
  },
  {
    id: RING,
    modelKey: "item-ring",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
    },
    name: "Child's Ring",
    aliases: ["ring"],
    description:
      "A tiny tin ring a child lost in the shallows, glinting only when the water is still.",
    tags: ["small", "lost"],
    properties: { hidden: true, value: 5 },
  },
  {
    id: CANDLE,
    modelKey: "item-candle",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
      lit: { colour: "#ffbf3c", intensity: 0.7, range: 3 },
    },
    name: "Candle",
    description: "A tallow candle burning on the chapel's windowsill.",
    tags: ["light"],
    properties: { flammable: true, lit: true, uses_left: 12 },
  },
  {
    id: PRAYER_BOOK,
    modelKey: "item-prayer-book",
    looks: {
      wet: { tint: "#93a3b5", roughness: 0.22 },
      dirty: { tint: "#9c6a45" },
      broken: { node: "breakable", hidden: true },
      open: { node: "lid", rotation: [1.25, 0, 0] },
    },
    name: "Prayer Book",
    aliases: ["book"],
    description: "A thin, well-thumbed book of prayers kept on the chapel bench.",
    tags: ["book", "sacred"],
    properties: { flammable: true },
  },
];

/** Where each object starts. The relic's chapel placement is replaced by the mystery seed later. */
export const starterPlacements: Placements = {
  [RELIC]: { inside: RELIQUARY },
  [RELIQUARY]: { at: CHAPEL },
  [CHAPEL_KEY]: { heldBy: MARA },
  [FISHING_ROD]: { at: COTTAGE_TOM },
  [ROPE]: { at: FARM },
  [BUCKET]: { at: WELL },
  [LANTERN]: { at: TAVERN },
  [BASKET]: { at: TAVERN },
  [BREAD]: { inside: BASKET },
  [ALE_MUG]: { at: TAVERN },
  [KNIFE]: { at: TAVERN },
  [SHOVEL]: { at: FARM },
  [RING]: { at: RIVER },
  [CANDLE]: { at: CHAPEL },
  [PRAYER_BOOK]: { at: CHAPEL },
};
