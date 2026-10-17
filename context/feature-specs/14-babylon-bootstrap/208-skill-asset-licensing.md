# 208 — Skill: Asset Licensing

Create the `asset-licensing` Claude Code skill so every session tracks where every asset came from.

## Implementation

1. Create `.claude/skills/asset-licensing/SKILL.md` with frontmatter `name: asset-licensing` and a specific `description` that triggers on: adding models, textures, animations, audio, or fonts; credits; licence questions.

2. Cover, briefly and project-specific:
   - free assets only: CC0 preferred, CC BY with credit; free-but-non-commercial is out; never a paid pack (see `context/art-sources-3d.md`)
   - third-party packs stay unmodified in `assets/third-party/<pack>/` with their licence file and the page they came from
   - recoloured, merged or optimised copies go in `assets/art/` with a note of what changed
   - some packs that were CC0 now ship under the creator's own licence (Quaternius's QAL): read the licence on the download page at the time of download and record it
   - Mixamo animations are not CC0: read Adobe's current terms before using one, and never ship the raw files on their own
   - every pack, model, animation, texture, sound and font is listed in the credits data

3. Add a `## Links` section with:
   - [Kenney assets](https://kenney.nl/assets)
   - [Quaternius](https://quaternius.com)
   - [KayKit (Kay Lousberg)](https://kaylousberg.itch.io/kaykit)
   - [Poly Haven](https://polyhaven.com)
   - [ambientCG](https://ambientcg.com)
   - [CC0 1.0 deed](https://creativecommons.org/publicdomain/zero/1.0/)

4. Add the skill to `.claude/skills/README.md`.

## Scope Limits

- no project code changes
- link to docs instead of copying them
- rules in `context/` win over the skill

## Check When Done

- the skill shows up in the skill list of a new Claude Code session
- every link in the skill's `## Links` section opens
- nothing in the skill contradicts `context/code-standards.md` or `context/architecture-context.md`
- `.claude/skills/README.md` lists the skill
