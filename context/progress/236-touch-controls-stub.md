# 236 — Input Abstraction

- Spec: [236-touch-controls-stub.md](../feature-specs/16-player-movement/236-touch-controls-stub.md)
- Status: ✅ Done
- Date: 2026-10-19

## What was done

`InputState` carries screen-axis movement and a single interaction press edge; `InputSource` samples it and owns suspension/disposal. Keyboard input implements the source. The world reads exactly once per frame, passes the sample to the controller and handles its interaction flag. Controllers accept injected analog samples without depending on DOM or device APIs. This is the requested touch/gamepad preparation; no new devices or on-screen controls were added.

## Verified

The first complete phase check passes (229 test files, 2,036 tests) and `npm run build` passes. Added world integration coverage then checks E through the real keyboard source, selection/event identity, marker visibility, repeat suppression, UI suspension and cleanup. Final counts and GPU measurements are in the phase validation record below.

## Phase validation

- Final `npm run check`: 229 files, **2,037 tests passed**, typecheck and lint passed. `npm run build` passed; game entry 259.21 KB / 78.85 KB gzip, Babylon startup 685.42 KB / 149.62 KB gzip. Existing >500 KB chunk warning remains.
- Real village navigation tests repeatedly push into buildings, the well and river, and verify sliding along the river bank. Worker tests confirm the player command, event and updated snapshot. Sim invariants hold after arrival and conversation departure.
- World integration test drives E from the real keyboard source through the world frame observer: one intent, matching marker, held-repeat suppression, UI suspension and marker cleanup. Injected analog input tests verify half-speed walking and idle when blocked.
- GPU browser: Brave/Chromium with Apple M4 Pro Metal, Medium graphics. W moves about 4.0 m in 1.6 seconds; live walk weight reaches 1 and returns to 0 after stopping. Text focus prevents movement. A rendered test-object fixture emits one event and displays the gold marker. The checked spawn command reports `loc:square`, matching the worker snapshot. Zero runtime exceptions. Interaction fixture is explicitly a test, not a rendered NPC.
- Two actual-game keyboard captures at Medium report about 59.8 FPS without a local model, with no browser exceptions. These are capped display measurements, not GPU timing or performance with Ollama. Landscape and portrait 18-second, 30 FPS H.264/AAC clips retain timestamped source frames and original synthesised audio. Beginning/middle/end frames and streams were inspected.
- Phase guide, eight-step executable walkthrough and three quiz questions, real input type example, guide story/scenes, file map, player-command guide, architecture/UI context and tracker updated. Article 23 and T76–T77, R28, I04 are local drafts in ignored `socials/16-player-movement/`. `python3 socials/check_posts.py` passes. Nothing published, committed or pushed.

### Invariant audit

Applied `.claude/skills/check-invariants/SKILL.md`, including mechanical searches, lint boundaries and review of the changed production code. No violations found.

| Invariant | Result and evidence |
|---|---|
| 1: deterministic pure sim | ✅ `sim/player/location.ts` uses only world input and typed events; no DOM, network, clocks or randomness. |
| 2: proposals validated | ✅ No model path changed; player command validates an existing destination. |
| 3: validated model responses | ✅ No model parser/schema changed. Shared checked command schema is reused by the bridge. |
| 4: nonblocking ticks | ✅ Location application is synchronous; rendering does not wait for a model. |
| 5: grounded claims | ✅ Knowledge/claim rules unchanged. |
| 6: seeded mystery truth | ✅ Mystery seed and accusation code unchanged. |
| 7: simulation ownership | ✅ Game sends through SimClient; only sim code updates the named player location. |
| 8: quoted player text | ✅ No text/prompt code changed. |
| 9: closed properties | ✅ No property vocabulary or property mutation added. |
| 10: content as data | ✅ No locations, objects or villagers added to production content. |

All eight phase specs are complete. Next is 237 in `17-npc-rendering`; no work from that folder was implemented.
