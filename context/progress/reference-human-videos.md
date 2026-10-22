# Four reference humans in the village renderer and new videos

Completed 2026-10-20, continuing `feature/reference-human-characters`.

The author requested adding the models to the npm renderer and making new videos while keeping older videos. They explicitly chose village footage plus all four characters.

## Implementation

- Added `npm run render`, opening the dev-only map showcase with `?characters=1`.
- Added `tools/map-showcase/characters.ts`. The two current player/Tom sources are reused, and the tunic and vest exports are loaded for this review only. Four copies use the shared asset lifecycle, animation names, navmesh paths and sun shadows.
- Added all-four/individual focus controls and Idle/Walk/Talk/Sit. Drag or scroll orbits and zooms the camera. The ordinary environment showcase continues to work without the characters parameter.
- The preview has staged routes and poses, with no simulation/model calls or new NPC identities. Existing runtime assignments remain cloak for player and workwear for Tom.
- Corrected depth-of-field focus to follow the active orbit camera's radius. The first capture used the environment focus distance and was blurred, so both formats were recaptured.
- Added separate capture and encoder scripts under `socials/video-source/`. Original frames, shot timing, metadata, check frames and older-video hash records are retained beside the new footage. Capture manifests and MP4s have overwrite guards, with `OUT`, `SOURCE` and `VIDEO_SUFFIX` for another take.

## Delivered videos

Both are 30 seconds, 30 fps H.264/yuv420p with AAC stereo. The landscape is 1280 x 720, the separately framed portrait is 1080 x 1920. Captions identify the group, navmesh walking and each individual outfit, and explicitly label the footage as staged renderer preview. Original synthesized audio comes from `audiolib.py`, with a retained seed and effect timing.

- `socials/17-npc-rendering/videos/twitter-reference-humans-village.mp4`
- `socials/17-npc-rendering/videos/instagram-reference-humans-village.mp4`

The scene was captured in headless Brave/Metal at High graphics with local minute 630. Output cadence is 30 fps using retained real capture timing. Source rendering cadence varies, so this is not a performance benchmark or a claim of continuous 30 fps gameplay.

## Verification

- Both capture runs loaded all four actual GLBs, each with 53 bones and four clips, without browser exceptions. The recorded per-shot states confirm that all four remain on walkable ground.
- Beginnings, walk shots, all four outfit close-ups and endings of both encoded videos were visually inspected. Captions fit, character silhouettes stay within the portrait frame and focus is sharp at the selected distance.
- Both files were decoded fully with ffmpeg. Metadata confirms dimensions, exactly 30 seconds, 30 fps, H.264/yuv420p and AAC stereo. `videos/source/reference-humans-village/video-report.json` retains dimensions, codec data, sizes and final SHA-256 hashes.
- All 26 earlier MP4s were hash-checked unchanged, with the original list in `existing-videos-sha256.json` beside the capture. No older video, capture source or article was overwritten.
- Typecheck, lint and production build passed. Three relevant test files / 16 tests passed (guide story, actual human exports, current player/navmesh/shadow/lifecycle integration). `git diff --check` passed.
- New article 27 and T83/R32/I09 drafts use inspected new-video cover frames. `post_links.py` and `check_posts.py` passed. No publication, staging or commit.

See [the phase media README](../../socials/17-npc-rendering/README.md) for viewing and reproduction commands and [the NPC guide](../../guides/17-npc-rendering/00-overview.md) for renderer ownership. These remain first-pass models, with face, hair and clothing refinement outstanding from the earlier art pass. The capture server was stopped after verification.
