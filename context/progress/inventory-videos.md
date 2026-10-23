# Inventory videos

Date: 2026-10-24. Branch: `feature/21-inventory`.

The author requested inventory videos in the existing HUD/UI style. Added two short demos, each with landscape and vertical exports, in local ignored `socials/21-inventory/videos/`:

- `twitter-inventory-transfer.mp4` and `instagram-inventory-transfer.mp4`: pick up a rope, drop it, give a loaf to Mara and put a bucket in an open basket.
- `twitter-inventory-use.mp4` and `instagram-inventory-use.mp4`: use a bucket at the river, then use a loaf on yourself.

`socials/video-source/capture_inventory.mjs` records actual UI clicks using Playwright and Brave. It mounts the real UI, bridge host and simulation with a silent mock brain. Initial placements and selected world targets are scripted. The background is the existing village image, not a live 3D scene. The videos disclose this on screen. No model calls or changes to game code, UI art or styles.

`socials/video-source/render_inventory.py` imports the existing HUD/UI compositor unchanged. It retains the parchment and gold frame, Fredoka lettering, chapter labels, caption plaques, enlarged detail panels, intro/outro animation and original synthesized music/effects. Capture metadata and recordings remain in `videos/source/` for reproduction.

Verification:

- Both recorded scenarios completed with no browser errors. Transfer assertions confirm rope at river, loaf held by Mara and bucket inside basket. Use assertions confirm wet bucket and consumed loaf.
- Initial frame inspection found close-ups following a closed panel. Capture timing markers now switch the enlarged view between the satchel, target chooser and result toast. Corrected chooser preview inspected before rerendering.
- JavaScript syntax check and Python compilation pass.
- All four MP4s decode successfully at 30 fps, H.264/yuv420p with AAC stereo: landscape 1280 × 720, vertical 1080 × 1920. Clips run about 23.5 and 20.8 seconds. Beginning, action and ending frames inspected in both layouts. Original stereo audio has nonzero signal and a 0.8 peak in the WAV masters.
- All eight earlier HUD/UI MP4 hashes match the pre-work snapshot. Social draft checks pass.
- Export and visual verification results are recorded in `socials/21-inventory/videos/source/verification.json` and the two inspection contact sheets.

T95–T96 and I19–I20 are local drafts with covers and accurate fixture disclosures. No article added because this is media for the already documented phase, with no new game feature. Nothing published, committed or uploaded. The game suite was not rerun for this media-only follow-up.
