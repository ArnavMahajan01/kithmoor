# 359 — Ambient Zones

Spec: [359](../feature-specs/29-audio/359-ambient-zones.md)
Status: Done
Date: 2026-10-25
Branch: feature/29-audio

## What was done

Existingassetstore loads4ambientfiles under prefixedkeys. World-session library decodesonce and preservesrawbytes. Nature/water/tavern layers use2sAudioClockfades; unchangedtargets do not restart. Birds05:00–18:00 yieldtocrickets,indoor naturequiet,rivergain0.85 vs0.2nearby, taverncrowdbed0.16. Unknownzonesquiet,no3Dpanningorsimwrite. Generation/desiredID checks ignorestaledecodes andabandonedfailures; disposestopsallincludingfadingvoices. Devvisit relocatesrenderplayertoauthoredanchor withordinaryzonesync; nightfixturestarts17:59.

## Verified

Typecheck/lint/build pass;307files/2403tests pass. Tests coverzones/dusk, unchangedloop, gainchanges,crossfades,caching,late/disposeddecode andfailedabandoneddecodeafterreselection. Updatedexistingmanifestexpectationforaudioentries andmarkedcontextfreecallbacks this:void. Native3D browser observesriver~0.193nearWell→~0.848atRiver, thenonlytavern0.16active;18:02onlycrickets0.28active,zeroerrors,outgoingnativeSourcesended. SeparateNativeclipIDs capturedbeforedecodeinputdetach. Startup657.33kB/184.83gzip,knownchunkwarningonly.
