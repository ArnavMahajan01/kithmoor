# Social Posts

The author posts about the project on Twitter, Reddit and Instagram. The drafts live in `socials/`, **one folder per phase of the feature specs** (`socials/08-knowledge/`, `socials/09-npc-conversations/`, …; the first two are combined: `00-01-project-and-setup` for the project as a whole and `02-03-world-model-and-actions`). Each folder holds that phase's Medium article(s), `twitter.md`, `reddit.md`, `instagram.md` for visual milestones, `images/` and `videos/`, and a `README.md` listing the specs, guides and progress records it covers and everything in it, with where each picture and video is used. `socials/README.md` is the index, with every post in order. This file holds the rules for keeping them going. Read it before writing a post. The rules for the articles themselves are in `context/medium-articles.md`.

## The one rule that keeps the posts useful

**After every important step, write new posts for it in the same change as the work, and add them to the end of the numbered lists. A post the author has marked `posted` is never reworked.**

- "Important" means the same as for an article (see `context/medium-articles.md`): a finished phase, a decision that changes how the project works, the first real-model result or one that taught something, a setup milestone, a mistake with a lesson. Posts can also be written for smaller things when there is something worth showing, like a new video or a number that changed.
- Posts are numbered in the order they are suggested for posting: `T02`, `T03`, ... on Twitter and `R02`, `R03`, ... on Reddit, with `I01`, `I02`, ... on Instagram, **shared across all folders**. `T01` and `R01` were posted by the author before these lists existed (the first lines of article 01 with the viewer screenshot). Numbers are never reused or renumbered. A new post takes the next number after the highest in any folder.
- A post goes in the folder of the phase it is about. A post about the project as a whole (where the build is, a devlog) goes in `00-01-project-and-setup`.
- Each new post gets a row in the status table at the top of its folder's `twitter.md`, `reddit.md` or `instagram.md` (`not posted`) and a numbered section, and a line in the folder's `README.md`. Then run `python3 socials/post_links.py`, which gives each row an `Open` column with a `text` link to the post's section and a `compose` link (Instagram uses its website link without caption prefill) that opens the site's new-post page with the text filled in, and refreshes the posting order in `socials/README.md`. The author decides which posts go out and when, so write more than will be used. The author edits the status.
- When a new article is written, add a Twitter announcement for it (like T25 to T35) and, if it has a clear story, a Reddit post or a thread.
- Several posts at once is fine. A few tweets, one thread and one Reddit post per milestone is a good size.

## What a post looks like

- Twitter: at most 280 characters, with 2 to 5 hashtags that fit the topic (`#gamedev #indiedev #AI #LLM #buildinpublic` and, for local-model posts, `#LocalLLM #Ollama`). A `[Medium link]` stands for a 23-character link. A thread is several numbered posts under one `T` number.
- Reddit: a title (at most 300 characters), a body of roughly 150 to 300 words, a `Where` line with subreddits that fit, and a note if a media post might need the body in a comment. Reddit posts are for people who might want to discuss the topic, so end with a real question when there is one.
- Every post that has a picture or video lists it, with alt text. Media paths are relative to the post's folder (`videos/clue-or-rumour.mp4`); a post may use another folder's media as `../07-memory/images/...`.
- Voice: the author's, first person, plain and friendly. The same style rules as the articles apply: no em dashes, no semicolons, no bold text, no feelings or opinions the author hasn't stated, no punchy announcer lines, no stacked buzzwords. These are drafts for the author to change into their own words.
- Twitter style (author request, 2026-10-25): use the early phase 00–14 posts as the reference. Give each draft a distinct subject, opening and reason to read: a concrete example, a bug and its cause, a design choice or a question the work answers. Avoid repeating feature lists, "real renderer/worker/sim", "scripted values" or "built with AI coding assistants" as a stock ending. Keep the existing project disclosure in the introduction and relevant articles/Reddit posts. Put capture details in the media notes and video captions, and include a short, natural qualifier in the tweet where it is needed to distinguish scripted behaviour from a model result. Do not imply a scripted clip is a live-model result.

## Honesty rules (these matter more than reach)

- Facts and numbers come from `context/progress/*.md`, the guides, or a command that was run. Do not state anything that wasn't checked. Numbers are true on the day the post is written.
- Say when a result comes from scripted answers or a mock and not a real model. Real-model results must come from the progress records and retain their measured limits. Never present a scripted example as something a model did.
- The pixel-art pictures (`characters.png` and the `NN-*.png` previews in each folder's `images/`) are placeholder concept sketches made for the articles, from before the game went 3D (2026-10-18). They are not the game's art. Call them concept sketches or placeholders in every post that uses them. Current 3D village captures are allowed and should be labelled as a render preview until actors and player controls exist. Keep historical sketches labelled as sketches.
- Keep the disclosure that the game is built with an AI coding assistants (Claude Code and Codex). It is in the intro posts and in the Reddit posts where it fits. Whether to keep, trim or expand it is the author's decision, but do not remove it without that decision. Some subreddits and platforms have rules about AI-assisted content, so the author should check them before posting.
- Describe each capability according to its current progress record. Do not present a renderer preview or a scripted simulation as playable gameplay or a real-model decision.

## Pictures and videos

- Cards (still images) and videos are made by `socials/video-source/make_videos.py`. Add a new scene function, an entry in `VIDEOS` or `CARDS`, and an entry in `HOME` (the folder it belongs to), then render with `python3 make_videos.py <name>`: videos go to the folder's `videos/`, cards to its `images/`. The set-up (a Python environment with Pillow, numpy and imageio-ffmpeg) is in `socials/README.md`. Look at a few frames with `--peek <name> <seconds>` before rendering, and look at the cards.
- Videos are 1280x720, 30 fps, H.264 with AAC stereo sound (what Twitter and Reddit accept), normally about 45 to 75 seconds when a UI walkthrough needs reading time. The author explicitly approved videos of about a minute on 2026-10-24. Use normal simulation speed and readable pauses, without compressing a tour into a rushed clip. Preserve existing exports. The captions are in the picture, because feeds usually start muted. The sound is made from scratch in `audiolib.py` (a soft music bed and small effects timed to what appears, listed in `SOUND` in `make_videos.py`), so there is nothing to license. Do not use sampled or downloaded music or voices without the author's say. They are built from boxes, text and real output of the simulation (`real-output*.json`, made by the `dump-*.mts` scripts in `socials/video-source/` with scripted answers). They must not show anything that isn't built. The map videos draw a sketch of the village (places and the real paths between them) and say on screen that it is a sketch, since the game has no art yet.
- Colours match the articles: cream background, tan for plain code, blue-green for the language model, dark for terminal output.
- Reuse the article pictures when they fit. Articles with a pixel-art preview image (`NN-*.png`) use it for their announcement post, labelled as a concept sketch.
- Medium can't host a video file. To show a video in an article, it is uploaded to YouTube, Vimeo or Twitter and the link pasted on its own line in the Medium editor.

## Checking

Run `python3 socials/check_posts.py` before finishing. It walks every folder and checks the character limits, the banned punctuation, that every media file exists, that numbers have no gaps or repeats across folders, that each post has a status row, that every `Open` link points at a real post, and that every link and image in the articles and folder READMEs exists.

## The posts so far

The full list, in posting order with each post's folder and status, is generated into `socials/README.md` by `post_links.py`. By folder:

| Folder | Posts |
|--------|-------|
| `00-01-project-and-setup` | T01–T05, T21, T23–T26, T39, T54, R01, R02, R05, R12, R15, R16, R20: what Kithmoor is, where the build is, built with an AI assistant, the one rule, placeholder villagers, the subreddit, articles 02 and 03, the day-in-the-village video |
| `02-03-world-model-and-actions` | T06–T08, T27, T28, R06: seven moves, a real log, same seed, articles 04 and 05 |
| `04-brain` | T09, T10, T15, T16, T29, T30, T33, R04, R07, R13: the local model, Ollama start and stop, testing, articles 06, 07, 10 |
| `05-npc-decisions` | T11, T31, T36: one turn of a villager, article 08, a thread |
| `06-referee` | T12–T14, T32, T34, T37, R03, R08: the referee and its first real results, articles 09 and 11 |
| `07-memory` | T17–T20, T22, T35, T38, R09–R11, R14: memory, reflection, feelings, article 12 |
| `08-knowledge` | T40–T42, T49, T52, T53, R17: facts and rumours, article 13, the clue-or-rumour, rumour-spreads and caught-in-a-lie videos |
| `09-npc-conversations` | T43–T45, T50, R18: conversations, article 14, the two-villagers video |
| `10-player-in-sim` | T46–T48, T51, R19: the player, article 15, the talking-to-a-villager video |
| `11-mystery` | T55–T59, R21: the stolen relic, article 16, the director, the accusation, the stolen-relic and three-ways-to-accuse videos |
| `12-sim-harness` | T60–T62, R22: article 17, the confession nobody made, the day-four memory bug |
| `13-worker-bridge` | T63–T65, R23: article 18, the clock doesn't wait for the model, the 0.1-minute drift bug |
| `14-babylon-bootstrap` | T66–T71, R24, R25: article 19, the same moment drawn twice, JavaScript and Steam, Babylon.js or Godot, article 20, render scale, the Kenney packs, the first frame |
| `17-npc-rendering` | T78, T79, T81, R29, I05, I07: article 24, a walk is a path plus two times, the villagers walking, thinking and talking (video), timing NPC walks from a simulation with no coordinates, the villagers in the village, a morning with the villagers (reel) |
| `19-ui-foundation` | T88–T90, R34, I14–I15: article 29, a tour of the overlay (video), the overlay and the live game (video, new template), the overlay in Preact over Babylon.js |
| `20-hud` | T91–T93, R35, I16–I17: article 30, the dot turns red when Ollama stops (video), the HUD in the running game (video), telling a quiet local model from a dead one |
| `21-inventory` | T94–T96, R36, I18–I20: article 31, a bucket at the river, the satchel and the use chooser (two videos) |
| `22-dialogue` | T97–T99, R37, I21–I23: article 32, waiting for an answer, talking to Tom and Tom offers a fishing rod (two videos) |

### Likely next posts

Not written until the work exists.

| When | Likely subject |
|------|----------------|
| `12-sim-harness` done | A run of several days on a real model: what it did |
| A bigger model tried on the referee cases | The same 22 cases, side by side |
| First graphics | The first real screenshot or clip of the 3D village, replacing the placeholder sketches |

## Instagram from the visual phases onward

Every visual phase milestone now includes `instagram.md` alongside Twitter and Reddit drafts, in the same phase folder. Number Instagram posts I01, I02 and so on across all folders, independently of T and R. Each gets a status row, caption in a text fence, media path, cover frame, accessible visual description and a useful question. Keep the same plain author voice and honesty rules. Preserve anything marked posted. Everything starts not posted, and nothing is uploaded automatically.

Create vertical Instagram exports at 1080 x 1920, 30 fps, H.264/yuv420p with AAC stereo, with the same readable pacing (about a minute where useful), plus landscape Twitter exports at 1280 x 720. Compose for each aspect ratio rather than cropping away the subject. Keep captions inside generous top, bottom and side margins. Put the hook and captions in the video so it works muted. Use only original generated audio from `audiolib.py` unless the author supplies another licensed source. These are our export choices, not a claim about the platforms' current limits.

Real 3D captures use `socials/video-source/capture_village.mjs` and `render_village.py`, with the setup in `socials/15-maps/README.md`. Keep capture source and timing metadata so the MP4s can be recreated. Inspect beginning, middle and end frames, verify duration, dimensions and audio/video codecs, then run `post_links.py` and `check_posts.py`. Instagram gets a link to its website plus a local caption link, without pretending the website accepts prefilled captions. Captions and posting remain the author's review step.

Phase 27 adds T108–T109, R43 and I30 in `27-safety`: the selected-line report and the six failures hidden by a weaker injection checker. Clips use scripted villagers; local-model eval scores are separate.

Phase29 audio exports use the newly implemented game output from seven verified CC0 sources, with licences and credits retained. This phase-specific demonstration keeps the actual mix, blips and transitions instead of replacing them with the usual generated soundtrack. Capture metadata records audio start offsets; no social image generation is used.

Phase30 adds T116-T117, R47 and I33: seven new villagers, private witnesses and Lune's Day2 arrival. New long videos retain actual credited game audio, normal speed and explicitly scripted capture decisions. Earlier exports stay unchanged.

Phase31 adds T118-T119, R48 and I34: a night at the inn and leaving an unfinished case safely. Long new live captures retain actual game audio, normal speed, explicitly scripted villagers and the actual sleep time skip. Prior exports remain unchanged; no social image generation.
