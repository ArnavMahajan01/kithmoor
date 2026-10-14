# Social Posts

The author posts about the project on Twitter and Reddit. The drafts live in `socials/` (Twitter in `socials/twitter/posts.md`, Reddit in `socials/reddit/posts.md`, pictures in `socials/images/`, videos in `socials/videos/`, and the Medium articles in `socials/medium-articles/`). This file holds the rules for keeping them going. Read it before writing a post. The rules for the articles themselves are in `context/medium-articles.md`.

## The one rule that keeps the posts useful

**After every important step, write new posts for it in the same change as the work, and add them to the end of the numbered lists. A post the author has marked `posted` is never reworked.**

- "Important" means the same as for an article (see `context/medium-articles.md`): a finished phase, a decision that changes how the project works, the first real-model result or one that taught something, a setup milestone, a mistake with a lesson. Posts can also be written for smaller things when there is something worth showing, like a new video or a number that changed.
- Posts are numbered in the order they are suggested for posting: `T02`, `T03`, ... on Twitter and `R02`, `R03`, ... on Reddit. `T01` and `R01` were posted by the author before these lists existed (the first lines of article 01 with the viewer screenshot). Numbers are never reused or renumbered. New posts continue after the highest number in the file.
- Each new post gets a row in the status table at the top of its file (`not posted`) and a numbered section. Then run `python3 socials/post_links.py`, which gives each row an `Open` column with a `text` link to the post's section and a `compose` link that opens the site's new-post page with the text filled in. The author decides which posts go out and when, so write more than will be used. The author edits the status.
- When a new article is written, add a Twitter announcement for it (like T25 to T35) and, if it has a clear story, a Reddit post or a thread.
- Several posts at once is fine. A few tweets, one thread and one Reddit post per milestone is a good size.

## What a post looks like

- Twitter: at most 280 characters, with 2 to 5 hashtags that fit the topic (`#gamedev #indiedev #AI #LLM #buildinpublic` and, for local-model posts, `#LocalLLM #Ollama`). A `[Medium link]` stands for a 23-character link. A thread is several numbered posts under one `T` number.
- Reddit: a title (at most 300 characters), a body of roughly 150 to 300 words, a `Where` line with subreddits that fit, and a note if a media post might need the body in a comment. Reddit posts are for people who might want to discuss the topic, so end with a real question when there is one.
- Every post that has a picture or video lists it, with alt text.
- Voice: the author's, first person, plain and friendly. The same style rules as the articles apply: no em dashes, no semicolons, no bold text, no feelings or opinions the author hasn't stated, no punchy announcer lines, no stacked buzzwords. These are drafts for the author to change into their own words.

## Honesty rules (these matter more than reach)

- Facts and numbers come from `context/progress/*.md`, the guides, or a command that was run. Do not state anything that wasn't checked. Numbers are true on the day the post is written.
- Say when a result comes from scripted answers or a mock and not a real model. Only the referee eval has run on a real model so far, and its result is mixed. Never present a scripted example as something a model did.
- The pixel-art pictures in `socials/medium-articles/images/preview-images/` are placeholder concept sketches made for the articles. They are not the game's art. Call them concept sketches or placeholders in every post that uses them. Do not make pictures or videos that look like real gameplay, because none exists yet.
- Keep the disclosure that the game is built with an AI coding assistant (Claude Code). It is in the intro posts and in the Reddit posts where it fits. Whether to keep, trim or expand it is the author's decision, but do not remove it without that decision. Some subreddits and platforms have rules about AI-assisted content, so the author should check them before posting.
- Describe planned things as planned (the mystery, gossip, lying, the graphics), not as built.

## Pictures and videos

- Cards (still images) and videos are made by `socials/videos/source/make_videos.py`. Add a new scene function and an entry in `VIDEOS` or `CARDS`, then render with `python3 make_videos.py <name>`. The set-up (a Python environment with Pillow and imageio-ffmpeg) is at the top of `socials/videos/source/vidlib.py`. Look at a few frames with `--peek <name> <seconds>` before rendering, and look at the cards.
- Videos are 1280x720, 30 fps, H.264 with AAC stereo sound (what Twitter and Reddit accept), about 15 to 30 seconds. The captions are in the picture, because feeds usually start muted. The sound is made from scratch in `audiolib.py` (a soft music bed and small effects timed to what appears, listed in `SOUND` in `make_videos.py`), so there is nothing to license. Do not use sampled or downloaded music or voices without the author's say. They are built from boxes, text and real output of the simulation (`real-output.json`, made by `dump-real-output.mts`). They must not show anything that isn't built.
- Colours match the articles: cream background, tan for plain code, blue-green for the language model, dark for terminal output.
- Reuse the article pictures when they fit. Articles with a pixel-art preview image in `preview-images/` use it for their announcement post, labelled as a concept sketch.

## Checking

Run `python3 socials/check_posts.py` before finishing. It checks the character limits, the banned punctuation, that every media file exists, that numbers have no gaps, that each post has a status row and that every `Open` link points at a real post.

## The posts so far

| Where | Posts | What |
|-------|-------|------|
| Twitter | T02 to T24 | The story so far: what Kithmoor is, the one rule, a real log, same seed, the local model, the referee and its first results, testing, memory, feelings, reflection, where the build is, a question, placeholder villagers |
| Twitter | T25 to T35 | One announcement per article, 02 to 12 (post each when the article is published) |
| Twitter | T36 to T38 | Threads: how a villager thinks, the referee on a 986 MB model, memory for NPCs |
| Twitter | T39 to T42 | The subreddit link, and the knowledge phase: article 13, rumours can't become clues, a thread on checking claims |
| Reddit | R17 | Checking what an LLM NPC claims against facts in code |
| Reddit | R02 to R16 | What Kithmoor is, the referee eval, Ollama start and stop, the model proposes and code decides, replayable worlds, testing, the referee pattern, memory, reflection, feelings as words, building with Claude Code, a test that tested nothing, what to forget, a devlog, asking for a starter art pack |

### Likely next posts

Not written until the work exists.

| When | Likely subject |
|------|----------------|
| `09-npc-conversations` done | Villagers talking to each other (a video of a real log is a good fit) |
| `12-sim-harness` done | A run of several days on a real model: what it did |
| A bigger model tried on the referee cases | The same 22 cases, side by side |
| First graphics | The first real screenshot or clip of the game, replacing the placeholder sketches |
