# Licensed audio playback derivatives

Prepared on2026-10-25 from the unmodified CC0 originals under `assets/third-party/audio/`. See each source's `SOURCE.md`, original/transcribed `LICENSE.txt`, source page snapshot and the shared full CC0 text. Creator credits remain in `assets/CREDITS.md`.

Rebuild with:

```sh
/tmp/kithmoor-video-env/bin/python tools/audio/build-audio.py
```

The script needs Python/numpy plus FFmpeg (or imageio-ffmpeg as the local fallback). It does not synthesize or record new sound. All inputs are downloaded, licensed third-party audio. The full source archive and original single-file downloads are preserved.

- Music: Another Page Studio's Overworld and TinyWorlds' Forest Ambience, resampled to44.1kHz stereo and peak-normalized to0.45, encoded as Ogg/Vorbis. Original submitted loops are retained musically, without inventing a new track.
- Ambience: excerpts of RandomMind's river, isaiah658's birds, Wolfgang_'s crickets and StarNinjas' crowd. Mono44.1kHz playback copies have a cyclic end/start blend of at most one second. The river excerpt starts60seconds into the retained original. The crowd is low-passed at1,200Hz to form a distant tavern bed. It is a filtered crowd recording, not generated villagers' dialogue.
- UI: selected unmodified-source Kenney clips, decoded to mono44.1kHz, peak-normalized and re-encoded. Source filenames and exact operations are in manifest.json.
- Speech blip: at most55ms of Kenney's select_001.ogg with edge fades of up to5ms (the original is shorter than55ms, yielding about40ms). Per-NPC pitch belongs to the later playback spec. This is a sound cue, not TTS.

`manifest.json` records each input/output hash, decoded duration, sample rate, channel count, peak/RMS before encoding and operations. Vorbis may change exact peak and container bytes on rebuild, so decoded checks also verify finite, non-silent samples and headroom. Runtime controllers use local bundled URLs, never a remote sound server.
