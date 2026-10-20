import { ACTIVITY_LOOKS, type ActivityLook } from "@content/activities";

const NONE: ActivityLook = {};

/**
 * How an activity label looks (242, 248): the entry for the first of its words in the content table, or nothing.
 * Time O(W) for a label of W characters, space O(W).
 */
export function activityLook(
  label: string,
  table: Readonly<Record<string, ActivityLook>> = ACTIVITY_LOOKS,
): ActivityLook {
  for (const word of label.toLowerCase().split(/[^a-z]+/)) {
    if (word && Object.hasOwn(table, word)) return table[word] ?? NONE;
  }
  return NONE;
}
