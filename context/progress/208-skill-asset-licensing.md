# 208 — Skill: Asset Licensing

- **Spec:** [208-skill-asset-licensing.md](../feature-specs/14-babylon-bootstrap/208-skill-asset-licensing.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `.claude/skills/asset-licensing/SKILL.md`: free assets only (CC0 preferred, CC BY with credit, a creator's own licence only if it allows a commercial game; non-commercial and paid tiers are out), licences change (Quaternius QAL: read the page on the day), Mixamo is not CC0 (read Adobe's terms, never ship raw files), where files go (`assets/third-party/<pack>/` unmodified with the licence file and a `SOURCE.md`; edited copies in `assets/art/` with a `NOTES.md`; `assets/CREDITS.md` for everything shipped), and the steps for adding an asset. `## Links` as the spec lists.
- A `npx skills find "game asset license"` search found only 2-install licence auditors and unrelated Unity skills; none kept.
- Listed in `.claude/skills/README.md`.

## Verified

- All 6 links return 200 (and the QAL page the skill also links).
- The skill appeared in this session's skill list.
- Nothing contradicts `art-sources-3d.md`, `code-standards.md` or `architecture-context.md` (which already names `assets/third-party` for unmodified packs).
