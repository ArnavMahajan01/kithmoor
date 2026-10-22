# Phase 18 verification — 2026-10-21

Branch: `feature/18-object-rendering`. Specs 252–257 complete. Existing reference-human, map-showcase and other unrelated changes preserved. No staging, commit, push or publication.

## Implementation

- Fifteen original, reproducibly built GLB props (922,584 bytes total after the 2026-10-21 remake; 467,956 before) and fifteen 128 × 128 transparent icons (101,866 bytes total; 76,778 before). Content schemas validate model keys and five visual property looks.
- Snapshot-driven world placement, visible open-container contents, instancing of repeated model/state combinations, and interaction registration. Missing slots/parents and cycles are omitted safely.
- Material variants isolate wet/dirty/lit states. Named lids rotate and named broken pieces hide. Instances preserve disabled child state. Optional point lights and eight-particle drip systems are off on Low, frozen by pause, and disposed on removal.
- Separate `heldObjects` snapshot data contains only each actor's first directly held, non-hidden item in id order. Tom/player use their real `hand_r` node, with corrected upright prop orientation. Models without a hand use a static icon in the bubble layer.
- Hover uses canvas-scaled scene picking and a name-only bubble. The layout enables thin-instance picking so roofs and walls occlude items. Highlight shells share geometry but use their own translucent material, avoiding Babylon's source-mesh overlay affecting repeated instances.

## Checks

- `npm run typecheck`, `npm run lint`, `npm run build` pass. Final app entry: 330.73 kB (114.73 kB gzip); primary Babylon chunk: 838.31 kB (184.52 kB gzip).
- Full Vitest suite: **245 files, 2,101 tests passed** (`npm test -- --maxWorkers=4`). Four workers avoid a default-concurrency 5-second navmesh test timeout seen during one run. No test timeout or expectation was weakened.
- `npm run icons`: all fifteen PNGs generated using the installed Brave browser, Babylon render-target screenshots and fixed lighting. Existing PNGs are retained by default; `-- --overwrite` regenerates them.
- Chromium/Metal preview (`npx tsx tools/object-preview/verify.ts high`): 14 world objects initially (hidden ring omitted); after held toggle, 12 world objects and 2 held representations. Tom attaches to `npc:tom:hand_r`; Mara has an icon fallback. Lantern hover resolves to `obj:lantern` and its label/highlight was visually inspected.
- Low: 2 scene lights, no particle systems with all effect flags on. High: 4 lights (2 scene + 2 local), 12 particle systems in the intentionally wet-everything preview. Medium showed the same local light/particle policy.
- Ten repeated off/on cycles after warm-up hold at 416 meshes, 95 materials, 4 lights, 12 particle systems and 2 pins on High. Low has no local lights or particles. Counts include cached templates and both character models, not just visible props. Pause freezes particles; removal returns to 2 scene lights, zero particles, zero object models/held representations and no hovered object.
- The NullEngine lifecycle test checks exact mesh/material/texture counts return to baseline after disposal. Additional tests cover actual GLBs, real Tom hand attachment, isolated highlight shells, held-object filtering, container placement and static PNG dimensions.
- Live game smoke (`npx tsx tools/object-preview/game-smoke.ts`): actual worker/village boot on Low, no browser errors, inspected screenshot in `/tmp/phase18-preview/live-game.png`.
- Guide story, walkthrough/quiz and type samples updated. `python3 socials/check_posts.py` passes. Article 28, T84/R33/I10 and inspected screenshots are local drafts in ignored `socials/18-object-rendering/`.

## Limits

These are functional and resource-lifecycle checks. GPU timing alongside a running language model is not measured; phase 28 retains that work. Props were remade on 2026-10-21 as detailed low-poly models with a display scale (see the 253 record). The inventory/action UI belongs to later phases. Production build still reports a Babylon chunk above its 500 kB advisory threshold.
