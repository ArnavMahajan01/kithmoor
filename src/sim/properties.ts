import { z } from "zod";

// The closed list of properties an object can have. The referee may only use these names, and object data
// is checked against them. Add a property only when a current object or rule needs it.

export type PropertyKind = "flag" | "number";

export interface PropertyDefinition {
  readonly name: string;
  readonly kind: PropertyKind;
  /** One line, written for the model as well as for people. */
  readonly meaning: string;
}

export const PROPERTY_VOCABULARY = [
  { name: "wet", kind: "flag", meaning: "Soaked with water." },
  { name: "lit", kind: "flag", meaning: "Burning or giving off light." },
  { name: "broken", kind: "flag", meaning: "Damaged and no longer works as intended." },
  { name: "open", kind: "flag", meaning: "Open, so its inside can be reached." },
  { name: "locked", kind: "flag", meaning: "Cannot be opened without the right key." },
  { name: "hidden", kind: "flag", meaning: "Not noticed by anyone who isn't searching." },
  { name: "edible", kind: "flag", meaning: "Can be eaten." },
  { name: "heavy", kind: "flag", meaning: "Too heavy to carry far; slows whoever carries it." },
  { name: "tieable", kind: "flag", meaning: "Can be tied to something or around something." },
  { name: "flammable", kind: "flag", meaning: "Catches fire easily." },
  { name: "sharp", kind: "flag", meaning: "Can cut." },
  { name: "dirty", kind: "flag", meaning: "Covered in dirt or grime." },
  { name: "length_m", kind: "number", meaning: "Length in metres." },
  { name: "uses_left", kind: "number", meaning: "How many more times it can be used." },
  { name: "value", kind: "number", meaning: "Worth in coins." },
] as const satisfies readonly PropertyDefinition[];

export type PropertyName = (typeof PROPERTY_VOCABULARY)[number]["name"];

/** All property names, in vocabulary order. A non-empty tuple so it can feed `z.enum`. */
export const PROPERTY_NAMES = PROPERTY_VOCABULARY.map((property) => property.name) as [
  PropertyName,
  ...PropertyName[],
];

/** Validates a property name from content, events, or referee output. */
export const PropertyNameSchema = z.enum(PROPERTY_NAMES);

const KIND_BY_NAME: ReadonlyMap<string, PropertyKind> = new Map(
  PROPERTY_VOCABULARY.map((property) => [property.name, property.kind]),
);

/** O(1). */
export function isKnownProperty(name: string): name is PropertyName {
  return KIND_BY_NAME.has(name);
}

/** O(1). */
export function propertyKind(name: PropertyName): PropertyKind {
  const kind = KIND_BY_NAME.get(name);
  if (kind === undefined) throw new Error(`property ${name} missing from the vocabulary`);
  return kind;
}

/** True if `value` is the right kind for the property: a boolean for a flag, a number for a number. O(1). */
export function propertyValueFits(name: PropertyName, value: unknown): boolean {
  return typeof value === (propertyKind(name) === "flag" ? "boolean" : "number");
}
