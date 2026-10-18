# 228 — Day/night lighting

- Spec: [228-day-night-lighting.md](../feature-specs/15-maps/228-day-night-lighting.md)
- Status: ✅ Done
- Date: 2026-10-18

## What was done

Reads RenderSnapshot.time.minute for sun direction/colour/intensity, hemisphere fill, sky, exposure and colour grade. Palette interpolates dawn, noon, dusk and blue night, continuous across midnight. Emissive material copies glow on authored windows and lantern surfaces. Sun shadows fade and their cached map refreshes as the direction moves. Reduced motion switches instantly. Dynamic light-receiving materials stay unfrozen, while geometry matrices remain frozen.

## Verified

`npm run check` passes: 221 test files, 2,019 tests. Targeted map, camera, environment, day/night, world cleanup and executable guide walkthroughs pass. `npm run build` passes. GPU browser checks use Brave/Chromium with Metal on this machine. The initial sandbox run could not bind local test servers, so the complete check was rerun with local-server access.

## Notes

Two lights only. No simulation clock writes or new per-object lights. The dev showcase has an explicit preview clock for noon/dusk/night and accelerated real-render footage, without actors or model calls.

## Phase delivery

Guides 04 and 05 in `guides/15-maps/`, guide-story entries, scenes and executable walkthroughs cover 221–228. Architecture and UI context describe the new runtime. Article 22 and Twitter, Reddit and Instagram drafts live in ignored `socials/15-maps/`. Three 18-second portrait Instagram videos and two 18-second landscape Twitter videos use real renderer captures, captions and original synthesised audio. No actor behaviour is staged, and accelerated preview time is labelled. Social workflow now requires Instagram drafts at visual milestones. No branch change, commit, push or publication was performed.

## Optional commit commands for later review

The author's instruction is to leave this branch uncommitted and not push. These commands are reference only and were not run. Review the full phase diff first because it includes earlier uncommitted work. No branch switch is needed on `feature/15-maps`.

```sh
git add package.json package-lock.json src/game/map src/game/camera src/game/look src/game/motion.ts src/game/motion.test.ts src/game/graphics-settings.ts src/game/graphics-settings.test.ts src/game/states tools/maps tools/map-showcase tools/guide-map guides/15-maps context/progress context/progress-tracker.md context/guide-story.md context/architecture-context.md context/ui-context.md context/social-posts.md context/medium-articles.md
# After separately reviewing and staging the earlier map/editor/art folders for this phase:
git commit -m "Complete village navigation, camera and environment"
```

Do not use `git add -A`. `socials/` is ignored and is not included in this command. Decide how to preserve local media before any later cleanup.
