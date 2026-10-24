# The player's investigation book

Covers: specs 306–314. Last updated: 2026-10-24.

J opens a parchment journal modal with six keyboard-accessible tabs: Clues, Rumors, People, Places, Notes and Accuse. Escape closes it and returns focus. The existing overheard-rumor destination remains available under Rumors.

[Journal](../../src/ui/journal.tsx) renders the book. [useJournal](../../src/ui/use-journal.ts) requests player journal data only while open, with at most one request in flight and stale-response protection. `getJournal` in the [client](../../src/bridge/sim-client.ts) sends a checked query. The [worker](../../src/bridge/worker-host.ts) answers using [getJournal](../../src/bridge/journal-view.ts), cloning only `world.journal`. Hidden NPC knowledge and mystery seeds never enter this response. Time/space cost is O(J) for the player's records, rather than cloning the whole world.

The overheard log routes a linked rumor id into UI selection and opens the Rumors tab. The book preserves that existing phase 22 behavior. Selected tab and rumor id are UI state, not simulation truth.

The Clues tab shows `clueDetails`: statements selected only from journal facts that are true, clue-marked and known to the player. A verified icon and word accompany the colour. Each includes its first source and game day. The query never dumps all mystery facts into the UI, and the tab has no linking behavior.

The Rumors tab reads only records the player heard. Each shows who said it and when, with an explicit unverified label and rumor icon/colour. A false fact-linked rumor becomes marked Disproved only after the player learns a true fact it contradicts. Private truth alone never reveals that label. No voting or manual marking is added.

Confirmed player conversations append the villager id once to `journal.metPeople`, alongside the existing conversation-started event. The People tab then shows name, role, usual home-place and only related facts/rumors already in the player journal. This record persists independently of the capped event log. The bridge indexes subject links once per query rather than searching the whole journal for each card.

The Places tab reads persistent `journal.visitedPlaces`, starting with the player spawn. Both real-time zone arrivals and completed headless player walks add a place once alongside their arrival event. NPC arrivals do not mark player visits. Cards show only visited place descriptions and related known clues, with no map.

The Notes tab sends the checked `addNote` player command. Notes are trimmed, capped at 500 characters and limited to 50. They stay as plain strings in journal world state for future saves. The generic narrated acknowledgment contains no note content. `quick-replies@2` removes notes from suggestion prompts, so notes never reach the model.

Snapshots include player journal counts. The feed takes the first counts as a baseline, then announces only increases with New clue/New rumor toasts. A star marker on J remains until the journal is opened. Repeated snapshots do not repeat the toast, and new entries arriving while the book is open do not set an unread marker. No sound is added.

Accuse lets the player choose a villager and cite verified clues. Review replaces the book content with a confirmation dialog, avoiding nested modal traps. Cancel preserves the case. Confirm sends the existing `accuse` command. Its warning explains that final results end the run, while suspected remains open. The bridge returns the last code-judged accusation result; the UI never judges evidence or asks a model.

The ending screen is added in spec 314. The bridge builds `endingSummary` only after a final outcome, so an open investigation or a suspected result cannot expose the solution. It supplies days, found clues and player-discovered lies. A full-screen parchment modal pauses the worker once, closes other panels and offers New Game or Title through the main-thread `GameFlowActions` port. The world owns those transitions and disposes its old sim and scene systems. The title menu itself is built in phase 31. No cutscene or model-built ending is added.
