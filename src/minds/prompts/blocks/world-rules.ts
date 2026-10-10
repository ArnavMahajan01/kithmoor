import { block } from "../helpers";

// What a body can do in this world, written as physics rather than a menu: the villager can intend anything, and
// these are the ways the world lets it happen. No examples of particular decisions, because examples bias the model.

/**
 * The rules of the world and the names of the places that exist, so plans use valid names. Pass the places in a
 * stable order (the decision prompt sorts them by id). Time O(P) for P places.
 */
export function worldRulesBlock(placeNames: readonly string[]): string {
  return block("How the world works", [
    "You have a body. With it you can walk to a named place, pick up something you can see, put something down (on the ground or into an open container), give something to someone who is here, say something aloud, use one thing on another, or wait while doing an activity.",
    "You may intend anything. Your plan is how your body would do it, step by step; the world decides what really happens.",
    `Places: ${placeNames.length === 0 ? "none known" : placeNames.join("; ")}.`,
    "Name things exactly as written here.",
  ]);
}
