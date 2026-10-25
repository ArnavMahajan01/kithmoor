# Sound belongs to one mixer

Covers: specs 357–363. Last updated: 2026-10-25.

[audio-manager.ts](../../src/game/audio/audio-manager.ts) owns one lazily created Web Audio context. Music, sound effects and ambience each connect through an independent gain bus to a master gain and the output. Audio is renderer/browser state, with no model call, simulation rule or saved investigation state. The manager separates browser sound ownership from asset data.

[AudioPreferences](../../src/bridge/audio-preferences.ts) checks three volumes from zero to one. Settings already persisted those fields; the Audio section now exposes percentage sliders using the shared range control. The UI's optional subscription port emits initial values and live changes. Game main forwards them into the manager, and both owners dispose the subscription. A denied storage write retains session settings and displays the existing session-only message. No UI module imports game runtime code.

The context is created only when needed. A real pointer/keyboard gesture asks it to resume, following browser autoplay rules. Before unlock, short effects are dropped rather than stored for a burst later. Loop sources may wait on a suspended context and begin when resumed. Missing audio support, a rejected resume or failed decoding returns an unavailable result while the game keeps running. See the browser's [Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices#autoplay_policy).

A voice connects its source through its own gain to the chosen bus. Callers can choose a loop, playback rate and per-voice level. Gain changes use short ramps, with a supported-method check before `cancelAndHoldAtTime` and a fallback for browsers without it. This avoids making that [limited-availability method](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/cancelAndHoldAtTime) a requirement. Later location/music controllers can fade voices using this same path. There is no spatial audio or speech synthesis.

Ended voices disconnect their source and gain. Immediate stop also cleans them up; disposing the manager overrides a pending fade, stops all voices, disconnects buses/master and closes its context once. At most 64 voices are retained, so a burst of effects cannot grow the set indefinitely.

Tests use a labelled fake Web Audio backend to inspect bus routing, ramps and cleanup, plus an actual UI preference subscription. The walkthrough below exercises checked settings and the unavailable-backend path without pretending to play sound. Licensed assets and zone/music transitions are connected below. Event effects, speech blips and focus muting are connected below.


## Licensed inputs, local playback files

Spec358 adds seven verified CC0 sources: Kenney's Interface Sounds, Another Page Studio's Overworld, TinyWorlds' Forest Ambience, RandomMind's river, isaiah658's birds, Wolfgang_'s crickets and StarNinjas' crowd. [Credits](../../assets/CREDITS.md#audio-phase-29) link each creator's page. The original archive/audio, exact shipped or explicitly transcribed licence, full CC0 text, dated source page and hashes remain under `assets/third-party/audio/`. Nothing uses a paid tier or a custom recording.

Modified playback copies belong under `assets/art/audio/`, with [reproduction notes](../../assets/art/audio/NOTES.md) and a checked manifest of source/output hashes. Music remains stereo, ambience/effects are mono. All are44.1kHz Ogg/Vorbis with peak headroom. Ambient excerpts blend their end/start into a cycle. The crowd is filtered for a distant tavern bed; it is not generated NPC dialogue. A short Kenney select cue supplies the later pitched blip. The source recording is preserved rather than labelled as our own work.

`audioAssetUrl` returns only bundled local URLs for the twelve selected clips. The manifest includes day/night music, river/birds/crickets/tavern ambience, click/panel/clue/item cues and a speech blip. Ambient and music playback are connected below; event feedback is connected below. `npm run audio:check` verifies all source/derivative hashes, provenance files and creator credit. Browser decode checks establish that the prepared files contain finite, non-silent samples with headroom; they do not claim a subjective listening review.


## Ambience follows the named zone

`createAmbientAudio` reads only snapshot player location and time. At outdoor places, birds are selected from05:00 until18:00, then crickets take over. Indoor places do not get that nature layer. River gain is0.85 at the river,0.2 at its graph neighbours and0 elsewhere, before the saved ambience bus volume. Nearby rooms may retain that faint river bed. The tavern uses a separate quiet filtered crowd layer. Unknown zones stay quiet. This is zone-based volume with no spatial panner or3D sound rule.

Three loop layers handle nature, water and the tavern bed. `createLoopLayer` starts the new loop at zero and ramps it up while stopping the old one with a two-second fade. Unchanged snapshots do not restart audio or its ramp. A changed target during decoding updates the desired result; an abandoned or failed decode cannot revive or stop a reselected location's sound. Ended voices are pruned, and disposing the layer stops even previously fading voices.

The existing asset manifest loads the four ambience files as raw bytes under prefixed audio keys. A world-session library decodes each requested clip once through the shared manager, leaves the original raw buffer intact and ignores late results after disposal. The world state owns the library, snapshot listener and layers, releasing them on exit. It never blocks simulation ticks on decoding.

The labelled live fixture's `visit` helper relocates only the render player to an authored anchor; ordinary player zone sync then reports the actual location. Its night fixture starts at17:59 for a normal-speed dusk check. These controls are for captures and verification, not a new player teleport mechanic.


## Two tracks follow village time

`musicForMinute` selects the day track from05:00 until18:00 and the night track otherwise. `createMusicAudio` owns a music-bus loop layer, using the same world-session decode cache as ambience. At a boundary the outgoing voice stops with a three-second fade while the incoming voice rises to0.7 before the saved music volume. Unchanged snapshots preserve the current loop. Pausing village time holds the selection; browser audio continues. This is a fixed day/night pair with no dynamic score.

The native browser check starts at17:59, observes both music voices during the transition, then only the night voice at18:03. The old source has ended rather than remaining silently connected. Unit coverage checks dawn/dusk boundaries, repeated snapshots and disposal.


## One cue for one action

`AudioCue` is a closed presentation-only port. `createAudioFeedback` watches actual panel/modal transitions and delegates control clicks at the overlay root. Within one activation it coalesces click plus panel/modal changes into one open/close cue. Keyboard panel changes use the same path. Disabled controls and initial mounting stay quiet. Timers, effects and subscriptions are removed with the overlay.

`createSimFeed` emits a new-clue cue only when an established journal count increases. Initial snapshots and restored saves establish a baseline without chiming. Player `picked_up` events emit pickup cues; a bounded512-event ID set suppresses repeated deliveries and resets on load. NPC pickups do not sound like player actions.

Game main creates a separate effects decode cache after asset loading, retained across world/title changes. `createSoundEffects` predecodes five bundled clips, routes each accepted cue once through the SFX bus and drops actions before readiness/unlock. It never replays pending actions after a decode. Shutdown ignores late results and releases resources. There is no voice playback.


## Small blips follow visible text

`NpcProfile.voicePitch` is an optional checked playback rate from0.5 to2. Mara uses1.15, Tom0.8 and Elda1.4. Old profiles remain valid with a default rate of1. This field is presentation data and never enters a prompt or changes NPC behaviour.

`createSpeechBlips` decodes the40ms local select cue once. The villager renderer calls it after projecting the bubble layer, with actual revealed lines and visibility. New nonspace characters may trigger one quiet SFX voice per120ms per villager. Unchanged text, whitespace, hidden/indoor/off-screen/distant speakers and already-completed text stay quiet. Hidden text advances the cursor without a later catch-up burst. A local queue line identity distinguishes consecutive identical utterances and page changes.

The rate limit continues across a gap between lines. Loading clears runtime cursors, and world exit ignores late decode results. This is pitched interface audio without TTS, recorded speech or synthesized words. The3D scene still reads ordinary `said` events, and the simulation never handles audio.


## Focus mutes the master

The Audio tab exposes **Mute when unfocused**, default on and persisted in the existing settings store. The checked audio preference port carries this flag alongside the mix. Older callers that omit it retain the default-on behaviour.

`createFocusMute` owns window focus/blur and document visibility listeners. Either a hidden tab or an unfocused window ramps the master to zero. Returning restores the master only if the document is visible; turning the setting off restores it even while unfocused. The three saved bus volumes remain unchanged, and no pause or worker command is sent. Disposal removes all listeners before the mixer closes.

Native browser verification opens another tab and observes the master reach zero while music/SFX/ambient gains retain their previous values. Returning restores the master. Unchecking the saved preference leaves it at one during a subsequent tab switch. This checks actual browser focus events and native nodes, without claiming a subjective listening review.
