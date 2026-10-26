import type { UseRule } from "@sim/actions/use-rules";

// What using things does in the phase 0 village. The first rule that fits wins, so put specific rules before
// general ones. Tags and properties here are the ones on the starter objects and places (see objects.ts and
// locations.ts); "self" and "person" are the tags the sim gives to a person used on. Checked in
// src/sim/starter-use-rules.test.ts.

export const starterUseRules: readonly UseRule[] = [
  {
    id: "light-source-on",
    when: { objectTags: ["light"], objectProps: { lit: false } },
    effects: [{ on: "object", set: "lit", value: true }],
    minutes: 1,
    message: "You light {object}.",
  },
  {
    id: "light-source-off",
    when: { objectTags: ["light"], objectProps: { lit: true } },
    effects: [{ on: "object", set: "lit", value: false }],
    minutes: 1,
    message: "You snuff out {object}.",
  },
  {
    id: "fill-vessel",
    when: { objectTags: ["vessel"], objectProps: { wet: false }, targetTags: ["water"] },
    effects: [{ on: "object", set: "wet", value: true }],
    minutes: 2,
    message: "You fill {object} at {target}.",
  },
  {
    id: "tie-rope",
    when: { objectTags: ["rope"], targetProps: { tieable: true } },
    effects: [],
    minutes: 2,
    message: "You tie {object} firmly around {target}.",
  },
  {
    id: "dig-farmland",
    when: { objectTags: ["digging"], targetTags: ["work"] },
    effects: [{ on: "here", set: "hidden", value: false }],
    minutes: 10,
    message: "You dig through the soil with {object}.",
  },
  {
    id: "dig-wilds",
    when: { objectTags: ["digging"], targetTags: ["wild"] },
    effects: [{ on: "here", set: "hidden", value: false }],
    minutes: 10,
    message: "You turn over the ground at {target} with {object}.",
  },
  {
    id: "rake-shallows",
    when: { objectTags: ["digging"], targetTags: ["water", "fishing"] },
    effects: [{ on: "here", set: "hidden", value: false }],
    minutes: 10,
    message: "You rake the shallows with {object}.",
  },
  {
    id: "cast-line",
    when: { objectTags: ["fishing"], targetTags: ["water"] },
    effects: [],
    minutes: 5,
    message: "You cast {object} into the water and wait for a bite.",
  },
  {
    id: "unlock-container",
    when: { objectTags: ["key"], targetTags: ["container"], targetProps: { locked: true } },
    effects: [{ on: "target", set: "locked", value: false }],
    minutes: 1,
    message: "You unlock {target} with {object}.",
  },
  {
    id: "lock-container",
    when: {
      objectTags: ["key"],
      targetTags: ["container"],
      targetProps: { locked: false, open: false },
    },
    effects: [{ on: "target", set: "locked", value: true }],
    minutes: 1,
    message: "You lock {target} with {object}.",
  },
  {
    id: "open-container",
    when: { objectTags: ["container"], objectProps: { locked: false, open: false } },
    effects: [{ on: "object", set: "open", value: true }],
    minutes: 1,
    message: "You open {object}.",
  },
  {
    id: "close-container",
    when: { objectTags: ["container"], objectProps: { open: true } },
    effects: [{ on: "object", set: "open", value: false }],
    minutes: 1,
    message: "You close {object}.",
  },
  {
    id: "eat-food",
    when: { objectProps: { edible: true }, targetTags: ["self"] },
    effects: [],
    needs: { hunger: -40 },
    consumes: true,
    minutes: 2,
    message: "You eat {object}.",
  },
];

/** New trade tools reuse the same checked primitive/property/needs rules, without a crafting system. */
export const ALL_USE_RULES: readonly UseRule[] = [
  {
    id: "repair-with-hammer",
    when: { objectTags: ["hammer"], targetProps: { broken: true } },
    effects: [{ on: "target", set: "broken", value: false }],
    minutes: 10,
    message: "You mend {target} with {object}.",
  },
  {
    id: "hoe-farmland",
    when: { objectTags: ["hoeing"], targetTags: ["work"] },
    effects: [{ on: "here", set: "hidden", value: false }],
    minutes: 10,
    message: "You loosen the soil with {object}.",
  },
  {
    id: "rest-with-draught",
    when: { objectTags: ["draught"], targetTags: ["self"] },
    effects: [],
    needs: { energy: 30 },
    consumes: true,
    minutes: 5,
    message: "You drink {object} and rest quietly.",
  },
  {
    id: "float-toy-boat",
    when: { objectTags: ["toy-boat"], targetTags: ["water"] },
    effects: [{ on: "object", set: "wet", value: true }],
    minutes: 2,
    message: "You float {object} on the water, then pull it back.",
  },
  {
    id: "water-potted-plant",
    when: { objectTags: ["vessel"], objectProps: { wet: true }, targetTags: ["plant"] },
    effects: [{ on: "target", set: "wet", value: true }],
    minutes: 2,
    message: "You water {target} with {object}.",
  },
  ...starterUseRules,
];
