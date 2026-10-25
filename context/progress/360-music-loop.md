# 360 — Music by Time of Day

Spec: [360](../feature-specs/29-audio/360-music-loop.md)
Status: Done
Date: 2026-10-25
Branch: feature/29-audio

## What was done

Added a fixed day/night selector at 05:00 and18:00. A music-bus loop layer shares the world decode cache, fades old/new voices over three seconds and preserves unchanged loops. World exit stops pending and fading voices. No dynamic score or simulation mutation.

## Verified

Typecheck, lint and build pass. Full suite:308 files,2404 tests. Native browser starts17:59 with music-day at0.7, observes both music tracks during the fade, then only music-night at0.7 at18:03 with no browser errors. Unit checks cover both boundaries, unchanged snapshots and disposal. Existing large-chunk warning remains.
