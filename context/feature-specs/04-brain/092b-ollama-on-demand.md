# 092b — Ollama On Demand

Install Ollama with a small model and run it only while a project command is running. Continues 092; no later spec is renumbered.

## Implementation

1. Install the Ollama command-line program (not the desktop app, which starts at login). Pull one small chat model and the embedding model. Everything together, program and models, must stay under 5 GB.

2. Write `tools/brain/ollama-process.ts`:
   - `ensureOllama({ url, … })` returns a server. If something already answers at `OLLAMA_URL`, use it and never stop it. If not and the URL is this machine, start `ollama serve` bound to `127.0.0.1` on that port, wait until it answers, and return a server whose `stop()` ends it. For another machine's URL, return an error instead of starting anything.
   - `runWithOllama(command, args)` runs a command with Ollama available, passes on its exit code, and stops the Ollama it started when the command ends, however it ends (success, failure, Ctrl-C, terminal closed, `SIGTERM`).
   - `stopAllOllama()` stops every `ollama serve` on the machine, for a server left behind by a hard kill.

3. Add `tools/with-ollama.ts` and `tools/ollama-stop.ts`, and the scripts `viewer:ollama`, `ollama:stop`, and `brain:ping` / `embed:ping` (now run through the wrapper).

4. Create the local `.env` for the chosen model. Add tests that use a stand-in server program (no real model). Update the setup guide and the `ollama` skill.

## Scope Limits

- no Ollama background service, login item, or desktop app
- no model benchmarking (that is the `bench:models` question in the tracker)
- the viewer does not call the model yet; `viewer:ollama` only keeps Ollama up beside it

## Check When Done

- the install and models total under 5 GB
- `npm run brain:ping` and `npm run embed:ping` work against the real model, and no `ollama serve` is running afterwards
- ending a wrapped command with Ctrl-C, a hangup, or `SIGTERM` also stops Ollama
- an Ollama that was already running is left running
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
