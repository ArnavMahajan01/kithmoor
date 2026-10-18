# 228 — Day/Night Lighting

Lighting follows the sim clock.

## Implementation

1. From `timeOfDay`, set the sun's direction, colour and intensity, the hemisphere fill, the sky colour and the exposure, with smooth changes (dawn warm, noon neutral, dusk orange, night blue).

2. At night, windows and lit lanterns glow (emissive) and the sun's shadows fade.

3. Respect reduced motion (switch instantly).

## Scope Limits

- no new lights per object (254 adds glow for lit things)

## Check When Done

- night looks blue, dusk orange
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
