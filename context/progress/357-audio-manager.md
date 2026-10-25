# 357 — Audio Manager

Spec: [357](../feature-specs/29-audio/357-audio-manager.md)
Status: Done
Date: 2026-10-25
Branch: feature/29-audio

## What was done

Added nativeWebAudio manager, music/SFX/ambient buses/master, checked preferences subscription between UI and game, lazy gesture unlock, dropped pregestureone-shots, suspended loops, pervoicegain/rate/fades, bounded64voices and full disposal. Nativeaudio unavailable/decode/resume failure does not stop game. Audio tab now exposes3percentages; no assets added. Game main owns manager/context/subscription; simulation/saves/modelaccess unchanged.

## Verified

Typecheck/lint/build pass;306files/2398tests pass. Focused fake-backend tests covergainrouting,initial/livevolume ramps,fadeoverridecleanup,once-onlycontextclose,unavailableaudio andnoearlyone-shotburst. UItestverifiesinitial/liveport andsavedsettings/unsubscription. Actualbrowsernativegains reachmaster1/music0.23/SFX0.71/ambient0,runningcontext,preferencespersistandrestore,zeroerrors. Inspected padded Audio tab /tmp/npc357-audio-settings.png. Corrected walkthrough reference from schema constant to owningfunction; full suite rerun green. Startup654.19kB/183.78gzip; existingchunkwarning only.
