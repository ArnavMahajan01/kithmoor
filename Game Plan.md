# LLM-Driven NPC Game — Planning Notes

> **Changed 2026-10-18:** the game is now 3D, rendered with Babylon.js, not 2D pixel art in Phaser with Tiled maps. The sections below about Phaser, Tiled and pixel art are the original notes and are kept as they were written. The current plan is in `context/` (start with `context/architecture-context.md` and `context/ui-context.md`), which wins where the two disagree.

A working document for a web game (later Steam) where NPCs are driven by an AI model instead of predefined enums, booleans, or behavior trees.

---

## 1. The Goal

- NPCs make their own decisions from what they perceive around them, using a model (local to start, even if answers are rough).
- **No predefined options, no scripted scenarios.** Input goes in, a decision comes out.
- Not a text-only or voice-only game. It should be visual, playable, decent-looking, and long enough to keep playing.
- An open world that starts small and constrained, and grows day by day.
- Target: web first, possibly mobile, later Steam.

---

## 2. The Core Design Problem

"No predefined options" can't mean the model's text drives the game directly. The engine still has to move a sprite, change an inventory, or open a door. The fix is to split it into two layers:

1. **The NPC mind (LLM)** decides *what it wants to do* in free natural language.
   - Example: *"I'll wade into the river and look for the ring the child dropped."*
2. **The world referee (a second LLM call, or the same model with a different prompt)** judges whether that's possible given the world state, and translates it into changes on a small set of **physical primitives**:
   - `move_to`, `pick_up`, `drop`, `give`, `say`, `use(object, target)`, `wait`
   - Property changes like `wet`, `broken`, `lit`

The primitives are like **physics, not a menu of choices**. The NPC never picks from options like "fish / sleep / trade." It can invent anything, and the referee decides what happens in the world.

Objects carry **properties and tags** instead of scripted interactions:

```
river: water, flowing, deep_in_middle
rope:  tieable, length=3m
```

This is what makes behavior emergent, and it means new content is added by writing object descriptions, not code.

---

## 3. The Game Concept

### Main pick: Top-down 2D village sim with a mystery at its center

Think *Stardew Valley's look* with *RimWorld's emergent stories*.

- You arrive at a small river village where something has happened: a missing person, a stolen relic, or a strange illness.
- **8–12 LLM-driven villagers**, each with a personality, secrets, relationships, and memories.
- They live their days on their own: farm, fish, gossip, lie, trade, form grudges.
- You solve the mystery (or cause chaos) by exploring, talking, giving items, eavesdropping, and making alliances.
- **Nothing about the solution is scripted.** Only the seed facts are fixed (e.g. "Mara took the relic because…"). How the truth leaks out depends on who talks to whom.

### Why this genre suits local models

- **Latency is tolerable.** Villagers can take 2–10 seconds to "think" while walking to their next spot. Real-time combat or stealth guards would expose slow models badly.
- **Bad answers become character.** A villager doing something odd reads as eccentric, not broken.
- **Natural length.** Days pass, relationships evolve, the mystery unfolds over many in-game days.
- **Grows well.** Start with one village and a river. Later: forest, a second town, seasons, trade routes, more mysteries, NPCs spreading rumors between towns.

### Alternatives

- **Island survival with a tribe.** Stranded with AI survivors who have their own agendas; they decide who gathers, who leads, whether to trust you. More resource mechanics, less talking.
- **Frontier tavern keeper.** You run an inn; travelers (LLM agents) arrive with stories, jobs, and conflicts. Smaller scope — a good first build if the village feels too big.

---

## 4. The NPC Decision Loop

```mermaid
flowchart TD
    A["Perceive<br/><small>Nearby objects, people, time</small>"]:::code --> B["Recall<br/><small>Relevant memories, goals</small>"]:::code
    B --> C["Decide intent<br/><small>Free text, anything goes</small>"]:::llm
    C --> D["Referee resolves<br/><small>Possible? Which primitives?</small>"]:::llm
    D --> E["Engine executes<br/><small>Pathfind, animate, update state</small>"]:::code
    E --> F["Write memory<br/><small>Outcome feeds next loop</small>"]:::code
    F -. loop .-> A

    classDef llm fill:#e9e4fb,stroke:#6b4fd8,color:#2a1f5c;
    classDef code fill:#dcf3ee,stroke:#1f8a70,color:#0f3d32;
```

**Legend:** purple = LLM call · teal = game code

### Making it work on weak local models

- **Think scheduling.** NPCs near the player think every few seconds. Distant ones think once per in-game hour, or get a cheap summary ("Mara spent the afternoon fishing"). One model call at a time, in a queue.
- **Structured output.** Ask for JSON and use the model server's JSON/grammar mode so bad output rarely breaks parsing:

  ```json
  {
    "thought": "The child looked upset near the river.",
    "intent": "Wade into the shallows and search for the lost ring.",
    "say": "Don't cry, I'll have a look."
  }
  ```

- **Memory like the Stanford "Generative Agents" paper.** Keep a log of observations. Retrieve memories by recency and relevance. Once a day, each NPC "reflects" by summarizing its log into beliefs (e.g. "I don't trust the newcomer").
- **Graceful failure.** If the referee rejects an action or the output is garbage, the NPC idles or mutters to itself. Never crash, never stall.

---

## 5. Screen Layout

- **Main view:** top-down pixel-art map, camera follows the player. Small thought/speech bubbles over NPCs. A `…` bubble while they're thinking hides latency and looks charming.
- **Bottom bar:** player actions — interact, give item, inventory. Talking opens a dialogue box (type freely or pick quick replies).
- **Side panel (toggleable) — "Mind Inspector":** click any NPC to see its current thought, goals, memories, and opinion of you. Your debugging tool, and possibly a game mechanic (e.g. a "read minds" item).
- **Journal:** auto-logged rumors and clues, since nothing is scripted and the player needs a way to keep track.

---

## 6. Tech Stack

### Recommended starting stack: TypeScript + Phaser + Ollama

| Piece | Choice | Notes |
|---|---|---|
| Game framework | **Phaser** (v4 is current) | Mature 2D web framework: tilemaps, sprites, cameras, input. Runs in any browser. |
| Language | **TypeScript** | |
| Maps | **Tiled** | Free map editor. |
| Art | **Kenney.nl**, **itch.io** asset packs | Looks decent without an artist. |
| Local model | **Ollama** or llama.cpp server | HTTP API the game calls. Start with a 3–8B instruction model from a current open family (Qwen, Llama, Gemma, Mistral). Check which is best at JSON output when you start. |
| Code editor | VS Code | |
| Mobile wrap (later) | Capacitor | |

### Put the AI behind one interface

```ts
interface Brain {
  think(prompt: string): Promise<unknown>; // returns parsed JSON
}
```

Then you can swap in, without touching game code:

- **WebLLM** — runs in the browser via WebGPU, no install for players
- **A cloud API** — better quality
- **On-device models** — for mobile

### Alternative engine: Godot 4

Pick it for a real engine with an editor and better native mobile/desktop exports. Tradeoff: less web-friendly, and LLM plumbing takes more work.

### Mobile reality check

Running a decent model on a phone is possible but slow and battery-hungry. Build for web and desktop first. For mobile, use a cloud model or accept tiny on-device models.

---

## 7. Is Phaser Free?

**Yes.** The Phaser framework is open source under the **MIT license**: free for personal and commercial games (including ones you sell), no fees or revenue share. Keep the license notice in the source.

### What the pricing page on phaser.io is about

phaser.io is the official site. Its pricing page covers optional **companion products**, not the framework. Their FAQ states Phaser is and always will be free and open source; Phaser Editor is a separate commercial product.

| Plan | Price | What it is |
|---|---|---|
| **Phaser** (browser tool suite) | Free* | Browser-based dev tools: code editor, pixel art / tilemap / atlas editors, sound generation, cloud storage. *AI tools require buying credits. |
| **Phaser Editor** | $12/month | Visual desktop editor (Windows/macOS/Linux) for professionals, VS Code integration, commercial rights. Stops working if the license lapses, but games you made keep working. |
| **Enterprise** | Custom | Per-seat licensing and priority support for studios. |

**For this project, none are needed.** Install Phaser via npm, code in VS Code, draw maps in Tiled — all free.

Source: [Phaser Pricing](https://phaser.io/pricing)

---

## 8. Build Order (keep it playable early)

1. Player walking around a village tilemap; 2 NPCs following daily schedules (no AI yet).
2. Hook up the **decide → referee → execute** loop for those 2 NPCs; debug with the Mind Inspector.
3. Add memory and reflection — NPCs remember you and each other.
4. Free-text dialogue with NPCs, plus gossip (NPCs share memories when they meet).
5. Seed the first mystery and scale to 8–10 villagers.
6. Expand: new areas, richer item properties, seasons, more mysteries.

---

## 9. Publishing on Steam (from a web build)

Yes, it's possible and common. A Phaser game is HTML + JavaScript, so you wrap it in a desktop shell.

### Step 1 — Wrap the web game as a desktop app

- **Electron** — most used. Bundles Chromium, behaves exactly like the browser. Builds are ~100+ MB before your assets. **Recommended for a first release.**
- **Tauri** — much smaller builds (uses the OS web view), but small rendering differences across Windows/macOS/Linux to test.
- **NW.js** — similar to Electron, historically popular for game ports.
- **Phaser Desktop** — listed under Phaser's open-source tools; worth checking.

With Electron, game code barely changes: add a small startup file and a build script (e.g. electron-builder).

### Step 2 — Solve the local-model question (the hard part)

On Steam, players expect it to just work when they click Play.

- **Bundle the model.** Ship llama.cpp (or similar) as a background process started by the Electron app, plus the model file. Download grows by several GB; publish realistic system requirements (RAM, GPU). **Check the model's license allows commercial redistribution.**
- **Use a cloud API.** Small download, better quality, but you pay per use → pushes toward a subscription or limited free tier.
- **Offer both.** Local by default, cloud option for weaker PCs.

Because the AI sits behind one `think()` interface, this is a swap, not a rewrite.

### Step 3 — The Steam side

1. **Register as a Steamworks partner** — identity, tax, bank details, and the Steam Direct fee per game (has been $100, recouped after $1,000 in revenue; confirm the current amount on Steamworks).
2. **Build the store page** — screenshots, trailer, description, content questionnaires. Launch as "Coming Soon" early to collect wishlists (they drive visibility at launch).
3. **Optional: Steamworks SDK** — achievements, cloud saves, overlay, via a Node library like steamworks.js. Not required to release.
4. **Upload builds** with SteamPipe, then submit store page and build for Valve's review.
5. **Release**, ideally after a demo during a Steam Next Fest.

### Step 4 — Steam AI disclosure rules (important)

- Steam's disclosure form splits AI use into **pre-generated** (made with AI tools during development) and **live-generated** (created while the game runs). This game is live-generated.
- For live-generated content you must explain the **guardrails** that stop the AI generating illegal content. Games without proper safeguards risk being pulled; players can report problems via the Steam overlay.
- Since the January 2026 update, **behind-the-scenes tools** (e.g. AI coding assistants) are exempt from disclosure.

**Build in from day one:**
- A content filter on NPC output
- Tight system prompts
- A "report this line" button

**Player sentiment:** a Quantic Foundry survey of ~1,800 gamers in late 2025 found 85% had a below-neutral attitude toward generative AI in games. Pitch what the AI *enables* (villagers who remember you, mysteries that unfold differently each time), not "AI" itself.

**Bottom line:** build for the web now, keep the AI behind a swappable interface, and the Steam port later is mostly packaging work.

### Sources

- [PC Gamer: Steam updates AI disclosure form](https://www.pcgamer.com/software/ai/steam-updates-ai-disclosure-form-to-specify-that-its-focused-on-ai-generated-content-that-is-consumed-by-players-not-efficiency-tools-used-behind-the-scenes/)
- [Steam AI Disclosure Rules Just Changed (Everyday AI Blog)](https://everydayaiblog.com/steam-ai-disclosure-rules-2026-update/)
- [Steam AI Disclosure Hits 20% of Games (Tech Insider)](https://tech-insider.org/steam-ai-disclosure-2026/)
- [I Read Every Word of Steam's AI Disclosure Policy (Production Alchemist)](https://www.productionalchemist.com/p/steam-ai-disclosure-rules-2026-what-indie-devs-need-to-know)
- [Phaser Pricing](https://phaser.io/pricing)

---

## 10. Open Next Steps

- [ ] Draft the NPC mind prompt
- [ ] Draft the world referee prompt
- [ ] Define the primitive action set and object property schema
- [ ] Set up the starter project (Phaser + TypeScript + Ollama call)
- [ ] Pick the first mystery's seed facts