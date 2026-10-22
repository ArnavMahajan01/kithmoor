# Reference-based human characters

Requested 2026-10-20. Branch: `feature/reference-human-characters`.

The author supplies four images under `reference/`, asks for descriptive filenames, and wants Blender human models matching their appearance instead of the existing cartoon miniature figures. This is an art iteration extending the character rendering work, not the next object/UI phase. Existing uncommitted NPC work must remain intact.

Scope: preserve reference images and rename them with a reversible hash-checked mapping; create four editable `.blend` characters, one per supplied reference, fully clothed and naturally proportioned, and export self-contained game `.glb` files, inspect rendered views and validate scale/materials/rig/animation. The author clarified that all four references should become separate characters: cloaked traveler, woodcutter, long-tunic traveler and vest/shirt character. Use each image's costume, colour and hair direction while keeping human anatomy. Do not replace female NPCs with these male designs. Keep animation support for game locomotion. Do not call a procedural first pass a photogrammetric likeness or final cinematic character.

Reference pixels stay outside runtime assets because their licences are unknown. An anatomical base from MakeHuman/MPFB may be used if its current CC0 asset licence is verified and originals/credits are retained. Clothing, hair and surface detail should be original work informed by the supplied references. No paid assets or code/plugin installation in the user's Blender preferences is required.

Completed outputs (2026-10-20): four editable `.blend` sources with packed maps and studio scenes, four self-contained meshopt/WebP game exports, source PNG maps and two rendered views per design. Player uses the cloaked traveler, Tom uses the woodcutter. Mara/Elda remain unchanged. The script reads CC0 asset data only, with source licence, pinned revision and download hashes retained.

| Model | Export triangles | GLB bytes | Export meshes | Blender deform bones |
| --- | ---: | ---: | ---: | ---: |
| `cloaked-traveler` | 43,292 | 871,372 | 13 | 53 |
| `woodcutter` | 38,864 | 810,512 | 11 | 53 |
| `tunic-traveler` | 36,104 | 823,544 | 12 | 53 |
| `vest-villager` | 39,210 | 833,872 | 12 | 53 |

Original generated colour maps are 2048 square and micro-normal maps 1024 square. Four clips use the game's existing names: `idle`, `walk`, `interact-right`, `sit`. There is one Blender armature per source. Per-mesh bind spaces export multiple glTF skins (11–13), so Babylon reports multiple skeleton instances with the same 53-bone structure. No texture resolution or geometry simplification was applied beyond the pinned optimizer's 2048 maximum texture dimension, meshopt and WebP compression.

Verification: all four renamed reference hashes match their originals. Actual final GLBs were loaded in Babylon's real loader, checking embedded images/buffers, scale (about 1.6 m), feet, skinning, clip names and positive-Z forward facing. The current player passes the actor test on the real village navmesh, including shadows, idle/walk playback, cleanup and re-entry. Headless Brave with Metal loaded all four exports and exercised Idle/Walk/Talk without runtime exceptions. Front and walking browser captures and Blender renders were visually inspected. Garment intersections prompted adjustments to the tunic and vest tails. The browser review caught and corrected a root-facing error.

Typecheck, lint and production build pass. The full suite passed: 239 files / 2,089 tests with four workers. All four Blender sources were reopened to verify packed textures, 53 bones, four actions and correct root orientation. `npm run characters` starts the local dev review page. `npm run art:characters` rebuilds sources and exports. See `assets/art/characters/reference-humans/README.md` for options and the model/reference mapping.

Limits: these are first-pass reference-based game assets, not scans, portrait replicas or finished cinematic models. Hair is mesh locks, faces use a common anatomical base with shape variation, cloth uses fitted shells and skinning rather than cloth simulation. Gesture/walk cycles are basic authored clips, not mocap. Facial expression, hair grooming, close-up cloth seams and deformation need more art refinement. Props such as the reference axe/basket were not modeled in this character pass. Existing women remain stylistically different until appropriate references guide their replacements. Further runtime cost alongside a local language model has not been profiled.

The build is reproducible from `tools/art/characters/build_reference_humans.py` and `tools/art/build-characters.ts`. Source geometry, texture and rig provenance is credited in `assets/CREDITS.md`. New article 26 and T82/R31/I08 are local drafts under ignored `socials/17-npc-rendering/`; no publication, staging or commit is performed.


## Village renderer and video follow-up

The author chose village footage plus all four characters. `npm run render` now shows all four together in the actual village renderer, with staged animation controls and orbit views. Two separate new 30-second landscape/portrait videos are delivered, preserving all 26 earlier MP4s unchanged by SHA-256. [Implementation, reproduction and verification](progress/reference-human-videos.md).
