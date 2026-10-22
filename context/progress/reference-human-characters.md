# Reference-based human characters

Completed 2026-10-20 on `feature/reference-human-characters`, following the author's request to use all four supplied images for separate Blender models.

- Renamed all four reference images descriptively and retained old names plus SHA-256 in `reference/renames.json`. Original pixels verified unchanged.
- Built cloaked traveler, woodcutter, long-tunic traveler and vest villager sources. Each has natural proportions, editable grouped meshes, packed generated cloth/leather/skin/hair maps, a 53-bone rig, four original actions and studio setup. Source files are 29–36 MiB each.
- Exported four self-contained meshopt/WebP GLBs, 0.77–0.83 MiB each. Source PNG maps and two Blender renders per model are retained. Reports include measured final export sizes and triangle counts.
- Pinned CC0 MakeHuman anatomy/morph/rig/weight assets and their licences/hashes. No MPFB addon code installed or bundled, and no user-reference pixels shipped as textures.
- Switched the existing player URL to the cloaked human and Tom's to the workwear human. Kept Mara/Elda and actor/controller contracts. The two other models remain independent assets available in the new dev review page.
- Added `npm run art:characters` rebuild and `npm run characters` orbit/face/Idle/Walk/Talk review. Updated current guides, guide story, art notes, credits and architecture/UI context.

Verification: reference hashes preserved, all four actual GLBs loaded with embedded textures, expected clips, finite geometry, skinning, metre scale, feet and positive-Z facing. Current player loaded on the actual village navmesh, with shadows, animator, keyboard route, disposal and re-entry tests passing. Brave/Metal reviewed all four final exports and controls without runtime exceptions. Render and browser captures inspected. Long garment intersections, protruding boot cuffs and a root-facing export issue were corrected during review. Typecheck/lint/build passed. Final suite: 239 files / 2,089 tests passed (four workers). All four Blender sources were reopened and verified to contain packed maps, 53 bones, four actions and unrotated export rigs.

First-pass limits remain in [scope and results](../reference-human-characters.md): faces, mesh hair and garment deformation need further artist refinement. No photoreal likeness, facial performance or cloth simulation is claimed. No runtime cost profile alongside a local model yet.

Article 26 and posts T82/R31/I08 are new local drafts with inspected Blender/browser images. `post_links.py` and `check_posts.py` pass. Nothing posted, staged, committed or pushed. Unrelated future feature-spec folders left alone. Review server stopped after verification.
