# Haunted Code: The Dimming

A spooky but cozy first-person web game that teaches total beginners their first programming ideas, one lantern at a time. It is the first step on a path toward Android development with Kotlin and Jetpack Compose.

**Play it:** https://esra-alhussain.github.io/lanterns-against-the-dimming/

Made for the Kiroween 2026 hackathon (Costume Contest category), built with [Kiro](https://kiro.dev).

## What it is

You hold a lantern in a dark mansion. **The Dimming** is a purple mist that swallows every light. In this game:

- **The Dimming is confusion made visible.** Every mistake shows smoke and darkness.
- **Lantern light is understanding made visible.** Every fix brings the light back.
- Every action also changes **real Kotlin code** in the **Spellbook**, live, so you see how your actions become code.

There are no programming words until a mission is solved. Then a card reveals the real name of the idea you just used.

At the end, you see the real code of a tiny Android app, **Lantern Maker**, made of the ideas you learned. The app is in [`/android`](android/LanternMaker.kt).

## How to play

1. **Enter the house.** A dark door asks for one click, so the sound can start. Then watch the intro: a low voice reads each line. Click, tap, or press Enter to move on. Skip skips it.
2. **Light the first lantern.** On the title card you can also turn on **Calm mode**.
3. **Explore the hallway.** Move the mouse (or your finger) to carry your lantern. Doors you can open glow amber. Doors that are not ready say "This door waits for more light."
4. **Mission 1: Memory jars.** The lantern needs 3 oil. Use the brass **+** and **−** buttons by the jar. Watch the Spellbook change as you pour.
5. **Mission 4: The repeat machine.** The city needs 100 lanterns before midnight. Make a few by hand, then use the machine. Set the dial and pull the lever.
6. **Finish.** See the Lantern Maker app on a phone, with its real code beside it.

Mistakes never end the game. Ember, a small moth, gives you a hint instead.

### Controls

| Action | Mouse or touch | Keyboard |
|---|---|---|
| Carry the lantern | Move the mouse or drag a finger | Tab moves between things and lights them |
| Press buttons | Click or tap | Enter or Space |
| Intro | Click to continue | Enter, Space or the right arrow. Escape skips |
| Sound | Round speaker button, bottom left | Tab to it, then Enter |

### Calm mode

Calm mode removes flashing and shaking, makes the light wider and steady, and keeps the sound to only soft wind and a gentle drone, with no scares. The game also follows your system's "reduce motion" setting.

### Sound

All sound is made in code with the Web Audio API, and starts after your first click. The only audio files are the four lines of narration in the intro (public/audio), made in a low, eerie voice by scripts/make-narration.mjs. It is scariest when the Darkness meter is at 100%. Every mission you finish makes the house calmer and warmer, and on success the scary sounds fade into a warm chime. A limiter keeps everything from getting too loud. The speaker button mutes it.

## How it was built with Kiro

The project follows Kiro's spec-driven workflow. Everything Kiro used is in the repo, in [`/.kiro`](.kiro):

- **Spec** ([`.kiro/specs/lanterns-against-the-dimming`](.kiro/specs/lanterns-against-the-dimming)): `requirements.md` (what the game must do), `design.md` (how it works) and `tasks.md` (the build order). Kiro read [`KIRO-BUILD-PLAN.md`](KIRO-BUILD-PLAN.md) and turned it into this spec. The work followed `tasks.md` task by task, and each task ended with tests, a build and a commit.
- **Steering** ([`.kiro/steering`](.kiro/steering)):
  - `product.md` says what the game is and its core rule.
  - `tone.md` keeps all mission text simple, kind, and short.
  - `design.md` holds the colors, fonts, and rules for the look.
- **Hook** ([`.kiro/hooks/grimoire-guard.json`](.kiro/hooks/grimoire-guard.json)): when a file in `src/missions/` is saved, it checks every mission. A mission is rejected when:
  - a step has no failure state,
  - a failure has no linked Spellbook line,
  - a hint or reveal line is longer than 15 words,
  - a programming word shows up before the reveal card, or
  - an art file is missing.

  It prints: *"The Dimming cannot advance without a player mistake. This puzzle is not haunted."* You can run the same check with `npm run validate:missions`.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.18 or newer (24 is what the game was built with). The mission check runs a TypeScript file directly, which older versions cannot do.

```bash
npm install
npm run dev        # play at http://localhost:5173/lanterns-against-the-dimming/
npm test           # unit tests
npm run lint       # code style
npm run build      # production build in dist/
npm run validate:missions
```

A push to `main` runs the tests, builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`). The site is a PWA, so it works offline after the first visit.

### Project map

```
.kiro/            steering, specs and the grimoire-guard hook
android/          LanternMaker.kt, the real Compose code shown in the ending
design/           look-target images (reference only)
public/art/       the game art
scripts/          tools: remove-bg.mjs, optimize-art.mjs, validate-missions.mjs
src/audio/        the Web Audio sound
src/components/   lantern light, hand, Spellbook, Ember, reveal card, and more
src/missions/     mission JSON files and the rules that check them
src/scenes/       intro, hallway, missions, ending
src/spellbook/    the code generator (pure functions, with tests)
src/state/        game state, saving and the scene router
```

## Tech

React, Vite and TypeScript, with no backend and no login. Progress is saved in your browser (`localStorage`) and the game still works without it. Tests use Vitest.

## License

[MIT](LICENSE). Copyright (c) 2026 Esra-Alhussain.

## Credits

- **Idea, game design and direction:** Esra-Alhussain.
- **Code:** written with Kiro.
- **Art:** painted with Gemini, then cleaned up with the scripts in `scripts/`.
- **Fonts:** [Fraunces](https://fonts.google.com/specimen/Fraunces), [Nunito](https://fonts.google.com/specimen/Nunito) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), all under the SIL Open Font License, used through [Fontsource](https://fontsource.org).
- **Built with:** [React](https://react.dev), [Vite](https://vitejs.dev), [Vitest](https://vitest.dev) and [vite-plugin-pwa](https://vite-pwa-org.netlify.app).

No third-party logos or trademarks are used in the game.
