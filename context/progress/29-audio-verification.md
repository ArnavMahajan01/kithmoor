# Phase29 audio verification

Status: Done
Date: 2026-10-26
Branch: feature/29-audio

Specs357–363 add one browser mixer, three buses, seven verified CC0 source contributions/twelve playback derivatives, zone ambience, fixed day/night music, coalesced effects, profile-pitched speech blips and default-on focus muting. Each spec has its own progress record and guide updates.

## Checks

- Typecheck, lint and production build pass. Full suite:313 files,2410 tests. Existing large Babylon chunk warning remains. Startup660.82kB,186.10kB gzip.
- Asset checker verifies all7 original hashes,12 derivatives, licences and credits. Its initial sandbox attempt hit the known tsx IPC restriction; the authorized elevated run passed.
- Native zone check: water increases near Well→River, tavern replaces outdoor nature, dusk yields crickets, outgoing sources end.
- Music: day at17:59, simultaneous fading voices at18:00, night alone at18:03.
- Effects: native source counts0→1 journal open→2 close→3 speed click. Baseline/load clues stay quiet and repeated pickup IDs do not sound twice.
- Speech: unit checks distinguish all three rates1.15/0.8/1.4. Actual Tom/Elda revealing text produces native rates~0.8/~1.4 and39ms decoded clips, no browser errors. The initial Low-preset dialogue capture timed out; High-preset fixture gives the intended conversation window.
- Focus: Playwright defaults to always-focused emulation even in a visible browser. After explicitly disabling that override, native focus loss takes master1→0 while buses stay0.5/0.7/0.5. Return restores the master; saved opt-out leaves it1 during subsequent focus loss. Actual check reports hidden=false/focus=false; hidden-state handling has separate unit coverage. Padded Audio tab screenshot inspected.
- Invariants preserved: audio is presentation state, profiles supply only a checked pitch, UI crosses optional presentation ports, and no model access or sim rule was added.

## Local media

Article40, Twitter T112–T113, Reddit R45, Instagram I32 are new drafts under socials/29-audio. Social validation passes:40 articles,32 Instagram posts,136 Twitter blocks, max280 characters. No existing posted draft was edited.

New landscape/portrait exports are70.87seconds,30fps H.264/yuv420p with44.1kHz stereo AAC,1280×720 and1080×1920. Eight final frames across start/middle/end were visually inspected. Actual game audio is tapped after the master, retained as source Opus and synchronized by recorded start offsets. A fixed3× export gain preserves relative slider changes; no replacement soundtrack or adaptive normalization. Intro/outro are quiet. Initial FFmpeg fade syntax failed and was corrected before both final exports.

Scripted villagers walk and talk at normal1× speed. Zone visits are labelled capture-only shortcuts. The dusk fixture starts17:59 then runs normally. Source metadata retains real events and zero browser errors. No social images generated, older exports changed, uploads, posts or pushes. Ignored socials/runs/skills remain local.
