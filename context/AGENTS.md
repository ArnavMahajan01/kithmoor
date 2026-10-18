## Application Building Context

This is a 3D village mystery game (low-poly, high camera, Babylon.js) where NPCs are driven by a language model instead of scripted behavior. Library versions move fast (Babylon.js, Vite, Zod, model servers). Check the installed version's docs in `node_modules/` or the official site before writing code against an API from memory. Heed deprecation notices.

Read the following files in order before implementing or making any architectural decision:

1. `context/project-overview.md` — product definition, goals, features, and scope
2. `context/architecture-context.md` — system structure, boundaries, state model, and invariants
3. `context/ui-context.md` — art direction, palette, typography, game view, and UI panel conventions
4. `context/code-standards.md` — implementation rules and conventions
5. `context/ai-workflow-rules.md` — development workflow, scoping rules, and delivery approach
6. `context/progress-tracker.md` — current phase, completed work, open questions, and next steps

Each phase is built on its own git branch, `feature/<phase folder>` (e.g. `feature/14-babylon-bootstrap`). Before starting a new phase, check the current branch and, if it isn't that phase's branch, give the author the commands to switch first (rules in `context/ai-workflow-rules.md` → Branches). Commit commands use `git checkout -b`, never `git add -A`, and stage only the current phase's work, by folder where possible.

Feature work is defined in `context/feature-specs/`. Specs are grouped into phase folders (`00-project-setup/`, `01-agent-skills/`, `02-world-model/`, …) and numbered globally (`001`, `002`, …). Implement them in number order, one spec at a time. `context/feature-specs/README.md` is the index.

`context/feature-specs/future-ideas/` (specs `F01`, `F02`, …) holds ideas for later. They are not part of the build order. Do not implement them until they are moved into a numbered phase.

Project skills live in `.claude/skills/` (index: `.claude/skills/README.md`). Specs titled "Skill: …" create them; each is placed right before the phase that first uses that tech.

`guides/` explains how the finished code works in plain language (start at `guides/README.md`). Read the relevant guide before changing code it covers, and update it in the same change. `context/guide-story.md` tells how the guides build on each other (what each adds, builds on, changes and leads to); keep its entries in step with the guides in the same change (a test checks every guide has one). `npm run guides` shows both in the browser, with each guide's visual village, a code graph built from the source, and a walkthrough and quiz (`tools/guide-map/walkthroughs/`, one per guide, checked by a test).

`socials/` holds a series of articles about building the game (rules in `context/medium-articles.md`), one folder per phase of the specs (`socials/08-knowledge/`, …), each with its article, posts, pictures and videos. After an important step (a finished phase, a real-model result, a decision that changes the project, a setup milestone), write a **new** article with the next number, in the same change as the work. Never edit a written article to add new material; only fix mistakes in it.

`socials/` holds everything for posting about the game: the articles, numbered Twitter, Reddit and Instagram posts, picture cards and short videos (rules in `context/social-posts.md`). Whenever a new article is written, or another important step finishes, also add new numbered posts for it to that phase's folder (`twitter.md`, `reddit.md` and `instagram.md`, continuing each platform's numbering), in the same change. Never rework a post the author has marked `posted`.

`Game Plan.md` in the repo root holds the original design notes. When it disagrees with the context files, the context files win.

Update `context/progress-tracker.md` after each meaningful implementation change. When a spec is finished, write its details (what was done, how it was verified, notes) to `context/progress/<spec file name>.md` and add a one-line row to the tracker's **Completed** table; keep the tracker itself to tables and short lists.

If implementation changes the architecture, scope, or standards documented in the context files, update the relevant file before continuing.
