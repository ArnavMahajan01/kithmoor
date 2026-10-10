<!--
status: draft
written: 2026-10-11
covers: the idea of the game, and the state of the project at the end of phase 06 (specs 001-119)
images: viewer-village.png
-->

# A Village Where Every Villager Thinks for Themselves

### Meeting Kithmoor, a game I'm building where nobody is scripted

I'm building a game and I'm going to write about it while it gets built instead of waiting until it is finished. The working name is Kithmoor, and it might change. It is a small 2D village game with a mystery in the middle, and what makes it different is the people who live in the village.

In most games a villager does what the writers decided for them. They walk a fixed path, say a fixed line and stand by the well at noon. In Kithmoor the villagers decide for themselves. Each one is driven by a language model, the same kind of technology that is behind AI chatbots. A villager looks at what is around them, thinks about what they want and then does something. Nobody wrote their day.

## What the game is about

The player arrives at a small village by a river and finds out that something has happened. The first mystery is a stolen relic from the chapel. The player walks around, watches the villagers go about their day, listens to what they say, talks to them, and gives and takes things to see what happens.

The solution to the mystery is not written down anywhere as a story. Only a few starting facts are fixed, like who has what and who knows what. How the truth comes out depends on who ends up talking to whom. The plan is for villagers to gossip and for some of them to lie, so the same mystery can play out differently every time. For the look of the game I'm aiming at something like Stardew Valley, and for the stories something like RimWorld.

## The problem with language models

A language model is good with words and bad with rules. Ask it what a villager does next and it might say that she flies over the chapel to look at the village. That sounds fine as a sentence, but it makes no sense in a game where people can't fly.

So the whole project is built around one rule. The model can say whatever it likes, but it never changes the world directly. It suggests, and ordinary code decides what really happens. Most of the next articles are about how that works, and if you only remember one thing from this series I would pick that one.

## Starting with the part you can't see

I didn't start with graphics. There is no art yet, no sprites and no map to walk around. The first phase of the project is what programmers call a headless simulation, which just means it runs without a window. It keeps track of the time, the places, the objects and the villagers, and it prints what happened as plain text.

The graphics will come later and all they will do is draw what the simulation says. I gave myself a rule here, which is that no drawing starts until the simulation passes a test I set for it. If the village doesn't work as text, a nice picture of it won't fix anything.

![The viewer: ten places, the paths between them with their travel times, and three villagers](images/viewer-village.png)

_This is the small tool I use to look at the world. Each box is a place, the lines are paths with their walking time, and the three round markers are Mara, Tom and Elda. It is a debugging page and not the game._

## The people and the places

For now there are three villagers.

- Mara is 41 and keeps the chapel and its keys. She doesn't like being questioned.
- Tom is 34 and works as a fisherman.
- Elda is 58 and runs the tavern. She has heard every rumour at least twice and likes to be the first to know.

The village has ten places: the square, the tavern, the river, the well, the chapel, the farm, the forest edge, and a cottage for each villager. Walking between them takes game time, anywhere from five to fifteen minutes. The relic, a key, a rope, a lantern, a fishing rod and a few other things are lying around in different places.

## How it is being built

I'm building the game together with an AI coding assistant called Claude Code. I decide what gets built and in what order, the assistant writes most of the code, and I read what it did and test it. The next article goes into how that works. Since the game is about AI, I didn't want to leave out that the game itself is built with it.

NOTE: This series is a journal and not a tutorial. You don't need to follow along on your own computer, and I'll keep the technical parts short.

## Where things stand

At the time of writing, the part you can't see is in good shape.

- The world exists, with time, places, objects and a record of everything that happens.
- Villagers can walk, pick things up, put them down, give things to each other, speak, use things and wait.
- A layer for talking to a language model is built, and a small model is installed on my computer.
- A villager can ask the model what to do next, and the answer gets checked before anything happens.
- A second, rarer question exists for odd ideas, and I call it the referee.

A lot is still missing. The villagers haven't lived a whole day on a real model yet, they have no memories, they don't talk to each other, the mystery isn't written and there are no graphics at all. I think it is better to write about a project while it is still unfinished, so these will show up in later articles as they get built.

## What this series covers

1. This article.
2. How I'm building a game with an AI assistant without losing control of it.
3. The one rule: the model proposes and the code decides.
4. Building the world before the AI.
5. Same seed, same story.
6. One door to the model.
7. Running an AI model on my own computer for under 5 GB.
8. Giving a villager a mind.
9. When the AI wants to fly: the referee.
10. How you test a game that talks to an AI.
11. The first real results from a small model.

## Summary

Now let's take a step back and go over what we learnt today.

- Kithmoor is a village mystery game where each villager is driven by a language model.
- Nothing about the solution is scripted and it depends on who talks to whom.
- A model is good with words and bad with rules, so it can only suggest and the code decides what happens.
- The simulation you can't see is built first and the graphics come later.
- The game is built with an AI coding assistant, and I'll say so whenever it matters.

Next article: _Building a Game with an AI Coding Assistant, Without Losing Control_
