# 259 — Skill: Game UI Design

Create the `game-ui` Claude Code skill so every session designs panels that match Kithmoor's look.

## Implementation

1. Create `.claude/skills/game-ui/SKILL.md` with frontmatter `name: game-ui` and a specific `description` that triggers on: designing or restyling HUD, dialogue, journal, inspector, menus.

2. Cover, briefly and project-specific:
   - use the built-in `frontend-design` skill for layout ideas, but tokens, fonts, borders, and radius rules from `context/ui-context.md` always win
   - the reading font for long text; the display font only for titles, labels and HUD numbers
   - the Visual Style section of `context/ui-context.md`: enamel and parchment frames with gold trim drawn as our own vector art, real icons, texture and depth, short smooth motion, any UI scale, no stock web look
   - panels sit over a live 3D scene: keep them compact, translucent where the scene should show through, and never covering the player's character
   - keyboard access and reduced motion on every panel

3. Add a `## Links` section with:
   - [UI context](../../../context/ui-context.md)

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
