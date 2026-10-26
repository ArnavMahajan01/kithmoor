import { objectId } from "@shared/ids";
import type { WorldObject } from "@sim/objects";
import type { Placements } from "@sim/placement";
import {
  CHAPEL,
  COTTAGE_TOM,
  FARM,
  RIVER,
  TAVERN,
  WELL,
  SMITHY,
  HERB_HUT,
  FARMHOUSE,
  MARKET_STALL,
  COTTAGE_PIP,
  COTTAGE_CASS,
} from "./locations";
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

// Trade tools and everyday belongings for the larger village (366). Original objects/placements stay available.
export const ANVIL = objectId("obj:anvil");
export const HAMMER = objectId("obj:hammer");
export const TONGS = objectId("obj:tongs");
export const HERBS = objectId("obj:herbs");
export const HERB_BASKET = objectId("obj:herb-basket");
export const PLANT_POT = objectId("obj:plant-pot");
export const SEED_SACK = objectId("obj:seed-sack");
export const HOE = objectId("obj:hoe");
export const CART = objectId("obj:cart");
export const MARKET_GOODS = objectId("obj:market-goods");
export const TOY_BOAT = objectId("obj:toy-boat");
export const WOODEN_SWORD = objectId("obj:wooden-sword");
export const SLEEPING_DRAUGHT = objectId("obj:sleeping-draught");
export const COIN_PURSE = objectId("obj:coin-purse");
export const COPPER_POT = objectId("obj:copper-pot");

export const INN_BED = objectId("obj:inn-bed");

export const ALL_OBJECTS: readonly WorldObject[] = [
  ...starterObjects,
  {
    id: ANVIL,
    modelKey: "item-anvil",
    name: "Anvil",
    description: "A scarred iron anvil on a stout wooden base outside the smithy.",
    tags: ["furniture", "metal", "work"],
    properties: { heavy: true, value: 40 },
  },
  {
    id: HAMMER,
    modelKey: "item-hammer",
    name: "Smith's Hammer",
    aliases: ["hammer"],
    description: "Bram's short iron hammer has a polished ash handle.",
    tags: ["tool", "hammer", "metal"],
    properties: { value: 12, broken: false },
  },
  {
    id: TONGS,
    modelKey: "item-tongs",
    name: "Forge Tongs",
    aliases: ["tongs"],
    description: "Long iron tongs keep a smith's hands away from hot metal.",
    tags: ["tool", "metal"],
    properties: { value: 8 },
  },
  {
    id: HERBS,
    modelKey: "item-herbs",
    name: "Bundle of Herbs",
    aliases: ["herbs", "herb bundle"],
    description: "Fresh mint and meadow leaves are tied together with twine.",
    tags: ["herb", "small"],
    properties: { value: 5, wet: false },
  },
  {
    id: HERB_BASKET,
    modelKey: "item-herb-basket",
    name: "Herb Basket",
    description: "A light woven basket leaves room for gathered plants.",
    tags: ["container", "woven"],
    properties: { flammable: true },
    capacity: 4,
  },
  {
    id: PLANT_POT,
    modelKey: "item-plant-pot",
    name: "Potted Thyme",
    aliases: ["thyme", "plant pot"],
    description: "A clay pot holds a small fragrant thyme plant.",
    tags: ["plant", "herb"],
    properties: { wet: false, broken: false, value: 6 },
  },
  {
    id: SEED_SACK,
    modelKey: "item-seed-sack",
    name: "Seed Sack",
    aliases: ["seeds"],
    description: "A tied linen sack holds next season's planting seed.",
    tags: ["seed", "cloth"],
    properties: { value: 10, flammable: true },
  },
  {
    id: HOE,
    modelKey: "item-hoe",
    name: "Farm Hoe",
    aliases: ["hoe"],
    description: "A broad iron blade is fitted across a long wooden shaft.",
    tags: ["tool", "hoeing"],
    properties: { value: 9, broken: false },
  },
  {
    id: CART,
    modelKey: "item-cart",
    name: "Handcart",
    aliases: ["cart"],
    description: "A heavy two-wheeled handcart waits beside the market pitch.",
    tags: ["furniture", "container", "wood"],
    properties: { heavy: true, broken: false },
    capacity: 5,
  },
  {
    id: MARKET_GOODS,
    modelKey: "item-market-goods",
    name: "Crate of Market Goods",
    aliases: ["market goods", "goods crate"],
    description: "A small wooden crate holds a mixed lot of sale goods.",
    tags: ["valuable", "trade"],
    properties: { value: 30, flammable: true },
  },
  {
    id: TOY_BOAT,
    modelKey: "item-toy-boat",
    name: "Toy Boat",
    aliases: ["boat"],
    description: "A carved wooden hull carries a little cream-coloured sail.",
    tags: ["toy", "toy-boat", "wood"],
    properties: { wet: false, flammable: true, value: 2 },
  },
  {
    id: WOODEN_SWORD,
    modelKey: "item-wooden-sword",
    name: "Wooden Sword",
    description: "A blunt practice sword bears a faded soldier's mark.",
    tags: ["toy", "wood"],
    properties: { value: 4, flammable: true, broken: false },
  },
  {
    id: SLEEPING_DRAUGHT,
    modelKey: "item-sleeping-draught",
    name: "Sleeping Draught",
    aliases: ["draught"],
    description: "Wren's corked blue bottle is labelled for a quiet rest.",
    tags: ["draught", "vessel"],
    properties: { value: 15, wet: false, broken: false },
  },
  {
    id: COIN_PURSE,
    modelKey: "item-coin-purse",
    name: "Coin Purse",
    aliases: ["purse"],
    description: "A tied leather purse holds a modest payment in silver.",
    tags: ["valuable", "trade", "small"],
    properties: { value: 25 },
  },
  {
    id: COPPER_POT,
    modelKey: "item-copper-pot",
    name: "Copper Pot",
    aliases: ["pot"],
    description: "A small copper cooking pot has a dark iron handle.",
    tags: ["vessel", "metal"],
    properties: { wet: false, value: 12 },
  },
  {
    id: INN_BED,
    modelKey: "item-inn-bed",
    name: "Inn Bed",
    aliases: ["bed"],
    description: "A simple bed on the tavern's sheltered side porch offers a night's rest.",
    tags: ["furniture", "bed", "wood"],
    properties: { heavy: true, flammable: true },
  },
];

export const ALL_PLACEMENTS: Placements = {
  ...starterPlacements,
  [ANVIL]: { at: SMITHY },
  [HAMMER]: { at: SMITHY },
  [TONGS]: { at: SMITHY },
  [HERB_BASKET]: { at: HERB_HUT },
  [HERBS]: { inside: HERB_BASKET },
  [PLANT_POT]: { at: HERB_HUT },
  [SLEEPING_DRAUGHT]: { at: HERB_HUT },
  [SEED_SACK]: { at: FARMHOUSE },
  [HOE]: { at: FARMHOUSE },
  [CART]: { at: MARKET_STALL },
  [MARKET_GOODS]: { inside: CART },
  [COIN_PURSE]: { at: MARKET_STALL },
  [TOY_BOAT]: { at: COTTAGE_PIP },
  [WOODEN_SWORD]: { at: COTTAGE_CASS },
  [COPPER_POT]: { at: TAVERN },
  [INN_BED]: { at: TAVERN },
};
