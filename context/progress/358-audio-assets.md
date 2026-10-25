# 358 — Audio Assets

Spec: [358](../feature-specs/29-audio/358-audio-assets.md)
Status: Done
Date: 2026-10-25
Branch: feature/29-audio

## What was done

Verified creator pages on2026-10-25 using asset-licensing skill. Retained Kenney InterfaceSounds1.0 archive/shippedlicence plus original Overworld, ForestAmbience, river, birds, crickets and crowd files with author/page/downloadURL/date/version/licenseevidence/hashes. Full CC0legaltext retained. EditedOggcopies live in assets/art/audio with notes/rebuildscript/source-outputmanifest; no customrecording. Day/nightmusic,4ambiencebeds,UIcues/shortblip use typedlocalassetURLs. Added credits/sourcecatalog and audio:check. Playbackcontrollers remain subsequent specs.

## Verified

All7original and12derivative hashes/provenance/credits verify. Nativebrowser decodesall12 with finite/non-silent samples andpeak<=0.4691, contexts resample files44.1kHz→48kHz. No subjective listeningclaim. Typecheck/lint pass;306files/2398tests pass includingnewguidecliplookup. Originals preserved (~14.9MB downloads plus834KBarchive), derivatives~1.6MB. Licences and source evidence are committed with this spec on feature/29-audio.

Provenance follow-up: git whitespace inspection reports the original publishers’ HTML/CRLF licence spacing. Those files remain verbatim. A scoped assets/third-party/audio/.gitattributes disables whitespace warnings for that third-party evidence instead of rewriting it.
