# Requirements: Haunted Code: The Dimming

Source of truth: `KIRO-BUILD-PLAN.md` (repo root). Section numbers below refer to that file.

## Introduction

A first-person web game that teaches total beginners their first programming ideas visually, on the path to Android (Kotlin + Jetpack Compose). The player holds a lantern in a dark mansion. The Dimming (purple mist) is confusion made visible. Lantern light is understanding made visible. Every mistake shows darkness. Every fix brings light back and changes real Kotlin code in the Spellbook. The game ends by showing the real code of a small Android app, Lantern Maker.

Scope: Intro, Hallway, Mission 1 (variable), Mission 4 (loop), Ending. The other six doors are locked.

Deadline: Dec 4, 2026, 2:00 p.m. PT (Kiroween 2026, Costume Contest).

## Decisions made where the plan was open

- There is no `ember-fly` image. Ember is one image (`ember-idle`) animated in code.
- Art ships as `.jpg` for intro, room and ending images and `.png` for objects, hand, Ember and UI pieces. The art loader accepts either extension by base name (plan section 9). Only `.jpg` files exist today, and no `obj-*` files exist yet, so placeholders cover those until the art arrives.
- Mission 4's Spellbook shows `var oil = 3` above `repeat(N)`, exactly as written in section 7.
- The Mission 4 dial goes from 1 to 120 (the plan said 1 to 100), so a pull with more than 100 lanterns can happen and shows "Too many!".
- Mission 1: the oil buttons move one step at a time, so the player always passes 3 on the way up. To make "Too much!" reachable, the reveal card appears only after the oil has stayed at 3 for 1.5 seconds. Changing the oil in that time cancels the success.
- Vite `base` is `/lanterns-against-the-dimming/` for GitHub Pages.
- Hint and reveal lines are limited to 15 words. Words are counted by splitting on whitespace, and a `{N}` placeholder counts as one word.
- Sounds are optional files in `public/audio/`. If none exist, the game stays silent.

## Requirements

### R1. Project, build and deploy
**User story:** As a judge, I want a public working URL, so that I can play without installing anything.

1. THE project SHALL be a static React + Vite + TypeScript site with no backend and no login.
2. THE repo SHALL be public, contain an MIT license, and keep the `/.kiro` folder (specs, steering, hooks).
3. WHEN code is pushed to `main`, THE GitHub Actions workflow `.github/workflows/deploy.yml` SHALL build the site and deploy it to GitHub Pages.
4. THE site SHALL be installable as a PWA (web app manifest and service worker) and SHALL load offline after the first visit.
5. THE game SHALL work on desktop and on a 390px-wide phone screen.
6. THE repo SHALL contain no third-party logos or trademarks and no secrets.
7. THE project SHALL include ESLint and Vitest, and `npm test` SHALL pass.

### R2. Game state and scene routing
**User story:** As a player, I want my progress remembered, so that I can come back later.

1. THE game state SHALL hold: current scene, completed missions, darkness percentage, calm mode, and each mission's in-progress values.
2. THE game SHALL route between the scenes Intro, Hallway, Mission 1, Mission 4 and Ending.
3. WHEN state changes, THE game SHALL save it to `localStorage` inside try/catch.
4. IF `localStorage` is unavailable or holds invalid data, THEN THE game SHALL start with default state and remain fully playable.
5. THE darkness meter SHALL start at 100%, drop to 75% when Mission 1 is completed, and drop to 50% when Mission 4 is completed.

### R3. Lantern light (first-person view)
**User story:** As a player, I want to explore a dark room with my lantern, so that discovering things feels magical.

1. THE scene SHALL be covered by a dark overlay with a soft circle of light at the pointer or finger, about 220px on desktop and about 170px on phone (CSS radial-gradient mask).
2. THE hand-with-lantern image SHALL sit in the bottom-right corner and sway gently.
3. WHEN the light passes over a clickable object, THE object SHALL show a glow outline.
4. WHEN the player presses Tab, THE game SHALL move focus to the next object and light it.
5. WHILE calm mode is on, THE game SHALL use a wider fixed light and SHALL NOT flicker or shake.

### R4. The Spellbook
**User story:** As a player, I want to see the real code change as I act, so that I connect my actions to code.

1. THE Spellbook SHALL show code in JetBrains Mono on top of the painted open-book image.
2. THE Spellbook text SHALL be produced by pure functions in `/src/spellbook/` from game state, and never be hard-coded in components.
3. WHEN the player takes any action, THE Spellbook SHALL re-render from the new state.
4. WHEN a mistake is active, THE linked line SHALL show a smoky purple highlight and a small smoke wisp.
5. WHEN a line is correct, THE line SHALL show a warm amber glow.
6. ON desktop, THE Spellbook SHALL appear on the right side of the scene. ON phone, it SHALL be a parchment bottom sheet that slides up.
7. THE code generator SHALL have unit tests.

### R5. Darkness meter
1. THE game SHALL show a painted vial (or a CSS bar if art is missing) at the top of scenes showing the darkness percentage.
2. WHEN the player makes a mistake, THE game SHALL show a local puff of smoke in the scene and SHALL NOT change the meter.

### R6. Mission 4: The repeat machine (hidden term: loop)
**User story:** As a player, I want to feel how tedious doing things by hand is, so that the loop feels like relief.

1. THE scene SHALL show `room-workshop-dark` and SHALL crossfade to `room-workshop-lit` on success.
2. THE scroll SHALL read "The city needs 100 lanterns before midnight."
3. THE scene SHALL offer a "Make one lantern" button. Each press SHALL add 1 to "Lanterns made: N / 100".
4. WHEN the button has been pressed 3 times, THE Ember hint SHALL read "This will take all night… try the machine." AND the machine SHALL start to glow.
5. THE machine SHALL have a dial (1 to 120), −1/+1 and −10/+10 controls, and a "Pull" lever.
6. THE Spellbook SHALL show:
   ```
   var oil = 3
   repeat(N) {
       makeLantern()
   }
   ```
7. WHEN the player pulls with N < 100, THE counter SHALL show N/100, the city SHALL keep dark windows, and the `repeat(N)` line SHALL be purple.
8. WHEN N = 99, THE hint SHALL read "One window is still dark. Count again?" OTHERWISE for N < 100 it SHALL read "Only N lanterns. The city needs 100."
9. WHEN the player pulls with N from 101 to 120, THE hint SHALL read "Too many! Lanterns are piling up on the floor." AND the `repeat(N)` line SHALL be purple.
10. WHEN the player pulls with N = 100, THE city SHALL light up (crossfade), the line SHALL be amber, and the reveal card SHALL show ITS REAL NAME, "A loop.", "A loop does the same job again and again, so you don't have to." and a "Continue" button.
11. WHEN the reveal card is dismissed, THE game SHALL mark Mission 4 done and set darkness to 50%.

### R7. Mission 1: Memory jars (hidden term: variable)
1. THE scene SHALL show `room-bench-dark` and SHALL crossfade to `room-bench-lit` on success.
2. THE scroll SHALL read "The lantern needs 3 oil."
3. THE scene SHALL show a jar with oil level 0 to 5 drawn in code, − and + buttons, and a lantern that switches between weak and bright art.
4. THE Spellbook SHALL show `var oil = N`.
5. WHEN oil < 3, THE lantern SHALL look weak, smoke SHALL leak, the line SHALL be purple, and the hint SHALL read "The lantern looks weak. Is there enough oil?"
6. WHEN oil > 3, THE oil SHALL spill over the jar, the line SHALL be purple, and the hint SHALL read "Too much! The oil is spilling."
7. WHEN oil = 3, THE lantern SHALL be bright, the room SHALL be lit with a warm bloom, and the line SHALL be amber. IF the oil is still 3 after 1.5 seconds, THEN the reveal card SHALL show ITS REAL NAME, "A variable.", "A variable is a labeled jar that holds a value." and a "Back to the hallway" button.
8. WHEN the reveal card is dismissed, THE game SHALL mark Mission 1 done and set darkness to 75%.

### R8. Mission data and validation
1. EACH mission SHALL live in `/src/missions/missionN.json` and be validated by `schema.ts` (id, door number, everyday name, hidden term, scroll text, steps, failure states with hint and highlighted Spellbook line, reveal title and reveal line, art file names).
2. THE validator SHALL reject a mission when any step has no failure state, any failure has no linked Spellbook line, any hint or reveal line is longer than 15 words, or any art file is missing from `/public/art/` (by base name, `.png` or `.jpg`).
3. THE validator SHALL have unit tests.
4. A Kiro hook `grimoire-guard` SHALL run when a file in `src/missions/` is saved, apply rule 2, and on failure show: "The Dimming cannot advance without a player mistake. This puzzle is not haunted."
5. NO mission text SHALL use programming words before the reveal card.

### R9. Hallway
1. THE scene SHALL show `room-hallway` with 8 doors titled: 1 "Memory jars", 2 "Picky jars", 3 "The dark lantern", 4 "The repeat machine", 5 "The recipe card", 6 "The lantern shelf", 7 "The shop window", 8 "The switch that remembers".
2. DOORS 1 and 4 SHALL be playable, with an amber glow. Door 4 SHALL unlock only after Mission 1 is done.
3. WHEN the player picks any other door, THE game SHALL show "This door waits for more light."
4. THE top of the scene SHALL show the darkness meter and "Missions done X / 8".
5. WHEN a door is entered, THE game SHALL play a short walk-in transition (zoom toward the door and fade).

### R10. Storybook intro
1. THE intro SHALL show four full-screen images in order, each with a slow zoom, a fade between them, one line of text, about 7 seconds each, built in code (not a video file):
   1. "Once, the city glowed all night long."
   2. "Then the Dimming came. It swallows every light it touches."
   3. "Only one light was left: the old lantern workshop."
   4. "Lanterns can push it back. But first, you must learn how they are made."
2. THE intro SHALL have a Skip button, and tapping SHALL advance to the next image.
   - Before the first picture, a dark door with an "Enter the house" button SHALL ask for one click, because browsers only allow sound after a click. That click starts the sound and the narration.
   - THE captions SHALL use the IM Fell English SC font with a warm amber glow (a cold ghostly glow when the Dimming is near), and the title SHALL use Cinzel Decorative.
   - THE intro SHALL layer sounds: a low hollow wind, creaking timbers, faint distant bells, and a soft rumble with whispers when the purple mist appears. IN Calm mode it SHALL have only soft hollow wind, very soft bells and a faint rumble.
   - A low, eerie voice SHALL read each caption (pre-made files in public/audio, with the browser's speech as a fallback). It SHALL stay silent when sound is muted and be softer in Calm mode. Each picture SHALL stay until its narration is done.
3. AFTER the fourth image, THE game SHALL show a title card "Haunted Code: The Dimming", a "Light the first lantern" button, and a Calm mode toggle with the note "no flashing, soft sounds".

### R11. Ending
1. THE scene SHALL use `end-city-lit` as the background.
2. THE scene SHALL show an HTML/CSS phone mockup of Lantern Maker with the number "12", "lanterns lit", buttons "Light 10" and "Add oil", and the chip "Oil running low!". THE buttons SHALL work.
3. THE Spellbook SHALL show the real code from `/android/LanternMaker.kt` with three highlighted lines and captions:
   - `var oil by remember { mutableStateOf(3) }`: "you built this with jars"
   - `repeat(10) { lit++ }`: "you built this with the repeat machine"
   - `var lit by remember { mutableStateOf(0) }`: "the switch that remembers"
4. THE scene SHALL show a hint ribbon by the phone that tells the player to tap "Light 10" and "Add oil" (there SHALL be no download button; the Android code is in the `/android` folder of the repo).
5. THE scene SHALL end with "You didn't read the docs. You saw the light."
6. THE repo SHALL contain `/android/LanternMaker.kt` with real Compose code.

### R12. Ember the moth, hints and sound
1. EMBER SHALL appear in every scene using the `ember-idle` image with a hover and wing-flutter animation done in code (no separate flying image), fly to the area of interest, and show hints of at most 15 words in the parchment ribbon.
2. THE game SHALL play optional soft sounds and SHALL respect browser muted-autoplay rules (start sound only after a user gesture).
3. WHILE calm mode is on, THE game SHALL play only soft wind and a gentle drone, with no scares.
4. THE sound SHALL be made in code with the Web Audio API (no audio files), start after the first click, have a mute button, and go through a limiter.
5. THE scariness of the sound SHALL follow the Darkness meter: scariest at 100%, calmer and warmer with each mission completed, and on success the scary sounds SHALL fade into a warm chime.

### R13. Art loading
1. THE loader SHALL find each image in `/public/art/` by base name and accept `.png` or `.jpg`.
2. IF an image is missing, THEN THE loader SHALL show a CSS placeholder of the right size and color, and the game SHALL stay playable.
3. BACKGROUNDS SHALL use `object-fit: cover` and keep important content in the center safe area.
4. OBJECTS SHALL be positioned in code (percent of the scene), never baked into backgrounds.
5. ALL words and numbers SHALL be rendered in code, never in images.

### R14. Design, accessibility and tone
1. THE UI SHALL use the design tokens, fonts and look from `.kiro/steering/design.md`.
2. THE content SHALL follow `.kiro/steering/tone.md`: simple English, at most one short sentence per idea, mistakes give hints and never "game over".
3. THE game SHALL respect `prefers-reduced-motion` by removing zoom, sway and transitions.
4. EVERY interactive object SHALL be reachable and operable by keyboard with a visible focus state.
5. THE phone layout SHALL work at 390px wide.

### R15. Documentation
1. THE README SHALL explain what the game is, how to play, how it was built with Kiro (specs, steering, hooks), the license, and credits.

## Definition of done
- Public URL works on desktop and phone and installs as a PWA.
- Intro, Hallway, Mission 1, Mission 4 and Ending can be played start to finish.
- Every wrong move shows smoke and a purple Spellbook line. Every fix shows light and an amber line.
- No programming words before reveal cards, and no more than one sentence per idea.
- `/.kiro` has specs, the three steering files and the hook.
- MIT license, README, no trademarks, no secrets.
- Unit tests pass.
