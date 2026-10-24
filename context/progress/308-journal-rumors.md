# 308 — Rumors Tab

Spec: [308](../feature-specs/24-journal/308-journal-rumors.md)
Status: Done
Date: 2026-10-24

## What was done

The checked journal view expands only heard rumors, with statement/source/day and an explicit unverified icon/label/colour. Fact-linked false rumors become marked Disproved only once the player knows a true fact they contradict. No private truth leak, voting or manual marking.

## Verified

Typecheck, lint and build pass. Full suite in the live-demo follow-up passed: 269 files, 2,262 tests, including the journal changes. The preceding four-worker run had one unrelated navmesh timeout, which passed individually. Tests verify hallucinated claims stay in rumors and disproval depends on learned evidence. Original rumor navigation remains covered by UI tests.
