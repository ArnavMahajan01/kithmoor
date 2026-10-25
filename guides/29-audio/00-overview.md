# Sound belongs to one mixer

Covers: spec 357. Last updated: 2026-10-25.

[audio-manager.ts](../../src/game/audio/audio-manager.ts) owns one lazily created Web Audio context. Music, sound effects and ambience each connect through an independent gain bus to a master gain and the output. Audio is renderer/browser state, with no model call, simulation rule or saved investigation state. This first spec has no sound assets.

[AudioPreferences](../../src/bridge/audio-preferences.ts) checks three volumes from zero to one. Settings already persisted those fields; the Audio section now exposes percentage sliders using the shared range control. The UI's optional subscription port emits initial values and live changes. Game main forwards them into the manager, and both owners dispose the subscription. A denied storage write retains session settings and displays the existing session-only message. No UI module imports game runtime code.

The context is created only when needed. A real pointer/keyboard gesture asks it to resume, following browser autoplay rules. Before unlock, short effects are dropped rather than stored for a burst later. Loop sources may wait on a suspended context and begin when resumed. Missing audio support, a rejected resume or failed decoding returns an unavailable result while the game keeps running. See the browser's [Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices#autoplay_policy).

A voice connects its source through its own gain to the chosen bus. Callers can choose a loop, playback rate and per-voice level. Gain changes use short ramps, with a supported-method check before `cancelAndHoldAtTime` and a fallback for browsers without it. This avoids making that [limited-availability method](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/cancelAndHoldAtTime) a requirement. Later location/music controllers can fade voices using this same path. There is no spatial audio or speech synthesis.

Ended voices disconnect their source and gain. Immediate stop also cleans them up; disposing the manager overrides a pending fade, stops all voices, disconnects buses/master and closes its context once. At most 64 voices are retained, so a burst of effects cannot grow the set indefinitely.

Tests use a labelled fake Web Audio backend to inspect bus routing, ramps and cleanup, plus an actual UI preference subscription. The walkthrough below exercises checked settings and the unavailable-backend path without pretending to play sound. Licensed assets, zone/music transitions, event effects and speech blips are the remaining audio specs.
