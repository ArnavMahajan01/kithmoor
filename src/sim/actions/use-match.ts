import type { PropertyName } from "../properties";
import type { UseRule } from "./use-rules";

// Choosing which rule applies. Matching is exact: every listed tag must be present and every listed property
// must have exactly the listed value (a property that isn't set doesn't equal anything). No fuzzy matching.

/** What a rule can look at: tags and properties. */
export interface UseSubject {
  readonly tags: readonly string[];
  readonly properties: Readonly<Partial<Record<PropertyName, boolean | number>>>;
}

/** The thing something is used on. `changeable` is true only for objects, whose properties can be set. */
export interface UseTarget extends UseSubject {
  readonly changeable: boolean;
}

function fits(
  subject: UseSubject,
  tags: readonly string[] | undefined,
  props: UseSubject["properties"] | undefined,
): boolean {
  if (tags?.some((tag) => !subject.tags.includes(tag))) return false;
  for (const [name, value] of Object.entries(props ?? {})) {
    if (subject.properties[name as PropertyName] !== value) return false;
  }
  return true;
}

function mentionsTarget(rule: UseRule): boolean {
  const { targetTags, targetProps } = rule.when;
  return (
    (targetTags?.length ?? 0) > 0 ||
    Object.keys(targetProps ?? {}).length > 0 ||
    rule.effects.some((effect) => effect.on === "target")
  );
}

/**
 * The first rule, in list order, that fits this object and target, or undefined. A rule that says nothing about a
 * target fits whatever the target is (or none). A rule with conditions on the target, or an effect on it, needs
 * one; and a rule with an effect on the target needs one that can be changed.
 * Time O(R * (T + P)) for R rules, T tags, and P properties.
 */
export function matchUseRule(
  rules: readonly UseRule[],
  object: UseSubject,
  target?: UseTarget,
): UseRule | undefined {
  return rules.find((rule) => {
    if (!fits(object, rule.when.objectTags, rule.when.objectProps)) return false;
    if (mentionsTarget(rule) && !target) return false;
    if (target && !fits(target, rule.when.targetTags, rule.when.targetProps)) return false;
    if (rule.effects.some((effect) => effect.on === "target") && !target?.changeable) return false;
    return true;
  });
}
