# Development Workflow

## Approach

Build this project incrementally using a spec-driven workflow. Context files define what to build, how to build it, and what the current state of progress is. Feature specs in `context/feature-specs/` define each unit of work. Always implement against these specs — do not infer or invent behavior from scratch.

## Scoping Rules

- Work on one feature spec at a time, in number order.
- Prefer small, verifiable increments over large speculative changes.
- Do not combine unrelated system boundaries in a single implementation step.
- The headless simulation (phases 00–12) comes before any Phaser work. Do not start rendering until the phase 0 evaluation gate (spec 197 in `12-sim-harness/`) passes, or the author accepts it as passed with known issues and schedules the fixes (done 2026-10-17; the fixes are due before phase 22).

## Future Ideas

- Specs in `feature-specs/future-ideas/` (`F01`, `F02`, …) are not scheduled. Never implement them as part of numbered work.
- To schedule one: move it into a numbered phase, give it a global number, resolve its "Decide before scheduling" notes, and update `project-overview.md` and `architecture-context.md` first.
- New ideas go into `future-ideas/` as new `F` specs, not into the numbered phases.

## When To Split Work

Split an implementation step if it combines:

- Simulation rules and rendering
- Prompt changes and game-code changes
- Brain adapter changes and UI changes
- Worker protocol changes and feature behavior
- Behavior that is not clearly defined in the context files

If a change cannot be verified end to end quickly, the scope is too broad — split it.

## Handling Missing Requirements

- Do not invent product behavior that is not defined in the context files.
- If a requirement is ambiguous, resolve it in the relevant context file before implementing.
- If a requirement is missing, add it as an open question in `progress-tracker.md` before continuing.

## Prompt Changes

- Changing a prompt means bumping its `PROMPT_VERSION`.
- Before and after a prompt change, run the harness on the same seed and compare the run reports. Record the comparison in the progress tracker session notes.

## Protected Foundation Files

Do not modify these unless a spec explicitly requires it:

- `assets/third-party/*` (asset packs — keep them as downloaded; put edits in `assets/art/`)
- third-party library internals and vendored code
- `src/content/mysteries/*` seed facts once a mystery is marked final in the progress tracker

## Articles

- `socials/` holds a series about building the game, one folder per phase of the specs (`socials/NN-phase-name/`), each with its articles, posts, pictures and videos. The rules (voice, depth, images, what counts as important) are in `context/medium-articles.md`; read that file before writing one.
- Write a **new** article, with the next number, after every important step: a finished phase, a decision that changes how the project works, the first real-model result or a result that taught something, a setup milestone, a mistake with a lesson. Do it in the same change as the work, after the progress record and the guide.
- Never edit an existing article to add new material, even on a close topic. Write a new one and link back. An old article may only get a correction of a mistake, a typo, or a broken link.
- Facts and numbers in an article come from the progress records, the guides, or a command that was run. Do not state anything about the project that was not checked, and do not write down something the author did or judged unless the record or the author says so.
- Put the new article in the folder of the phase it is about, add it to the series table in `context/medium-articles.md` and to that folder's `README.md`. Look at every image before using it.

## Social posts

- Each `socials/` folder also holds that phase's Twitter and Reddit posts (`twitter.md`, `reddit.md`), picture cards (`images/`) and videos (`videos/`); `socials/README.md` is the index. The rules are in `context/social-posts.md`; read that file before writing a post.
- After every important step, and whenever a new article is written, add new numbered posts to the phase's folder (continue the shared numbering, add a status row, never renumber), update the folder's `README.md`, and run `python3 socials/post_links.py`. Add a card or a video when there is something worth showing.
- Never rework a post the author has marked `posted`. Say when a result comes from scripted answers and not a real model, call the pixel-art pictures placeholder concept sketches, and keep the AI-assistant disclosure.
- Run `python3 socials/check_posts.py` before finishing.

## Keeping Docs In Sync

Update the relevant context file whenever implementation changes:

- System architecture, boundaries, or import directions
- State model or save format
- Prompt contracts (output schemas)
- Code conventions or standards
- Feature scope

Progress state must reflect the actual state of the implementation, not the intended state.

## Before Moving To The Next Spec

1. The current spec works end to end within its defined scope, and every "Check When Done" item is true.
2. No invariant defined in `architecture-context.md` was violated.
3. `npm run typecheck`, `npm run lint`, and `npm test` pass.
4. `progress-tracker.md` reflects the completed work.
5. The matching guide in `guides/` is updated to describe the code as it now stands (see "Guides" in `code-standards.md`).
