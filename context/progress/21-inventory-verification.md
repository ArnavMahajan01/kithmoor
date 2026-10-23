# Phase 21 inventory — verification

2026-10-23, branch `feature/21-inventory`.

Implemented 280–285. The author authorized resolving 283 with existing rule-driven self/object/current-location use; see [its record](283-use-item.md).

- Typecheck, lint and production build pass. Build retains the existing chunk-size advisory.
- Full suite: 260 files, 2,231 tests passed, with localhost access for existing HTTP tests.
- UI/bridge subset: 21 files, 149 tests passed.
- Eleven inventory integration tests use the real worker host/client/simulation with a non-answering test brain. They verify six-slot inventory and descriptions, pickup/drop placement, rejection feedback, give, stale target prevention, open-container placement keyboard toggles, river-bucket use, food on self, highlighted-object use, cancellation and unsupported-use refusal.
- Existing sim rules validate busy state, presence, weight, capacity and container openness; UI sends commands, never applies ownership changes itself.
- Headless Brave: live empty satchel inspected at 1280×720 and 390×844, six slots visible. Screenshots: `/tmp/npc-inventory.png`, `/tmp/npc-inventory-small.png`. Transfers were verified in integration tests, not by navigating the 3D village in the browser.
- No generated/replaced art or changes to shared palette, fonts, slots or frames.
- No real-model gift-reaction assertion; existing perception/mind behavior is reused without modification.
- Guide and runnable walkthrough added; 97 guide/story checks pass. After isolating picker state per UI store, all 13 inventory/store checks pass. The full run also covers the new inventory visual scene registration.


## Use completion and browser check

The real target modal was inspected at 1280×720 and 390×844 using a scripted in-process worker, no real model, and the existing village backdrop. Clicking Current location: The River changed the held bucket's wet property to true through the normal command path. Screenshots are saved in `socials/21-inventory/images/use-targets.png` and `use-targets-small.png`, with capture source beside the local drafts.

Player use remains rule-driven. The UI displays used-event result text, narrated-event text if supplied, and sim rejections. No new model-referee request, prompt or sim rule was introduced.

Article 31 and T94/R36/I18 were added as local drafts in ignored `socials/21-inventory/`. Social link generation and checks pass. Nothing committed or published.
