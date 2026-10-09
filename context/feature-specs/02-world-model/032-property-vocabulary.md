# 032 — Property Vocabulary

The closed list of properties objects can have. The referee may only use these.

## Implementation

1. Create `src/sim/properties.ts`.

2. Define a `PROPERTY_VOCABULARY` constant. Each entry has a name, a kind (`flag` or `number`), and a one-line meaning. Start with:
   - flags: `wet`, `lit`, `broken`, `open`, `locked`, `hidden`, `edible`, `heavy`, `tieable`, `flammable`, `sharp`, `dirty`
   - numbers: `length_m`, `uses_left`, `value`

3. Export `PropertyName` as the union of names.

4. Add `isKnownProperty(name)`.

## Scope Limits

- don't add properties that no current object or rule needs

## Check When Done

- an unknown property name fails type-checking and `isKnownProperty`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
