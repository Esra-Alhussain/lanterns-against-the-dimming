# KIRO BUILD PLAN: Haunted Code: The Dimming

> **For Kiro:** this file is the single source of truth for the project. Read all of it before creating the spec. Follow it step by step. When something is unclear, choose the simplest option that keeps the game playable, and note the choice in the spec.

---

## 1. What we are building (one paragraph)
A spooky but cozy **first-person web game** that teaches total beginners their first programming ideas visually, on the path to Android development (Kotlin + Jetpack Compose). The player holds a lantern in a dark mansion. **The Dimming** (soft purple mist) is confusion made visible; **lantern light** is understanding made visible. Every mistake shows darkness; every fix brings the light back AND changes real Kotlin code in the **Spellbook**, live. At the end, the player sees the real code of a tiny Android app, **Lantern Maker**, made of the ideas they learned.

Hackathon: Kiroween 2026, Costume Contest category. **Deadline: Dec 4, 2026, 2:00 p.m. PT.**

## 2. Hard rules
- Built with Kiro. Public repo, MIT license, keep the `/.kiro` folder (specs, steering, hooks) in the repo.
- A public URL to the working game. Works on desktop and phone (390px wide). Installable as a PWA.
- No third-party logos or trademarks anywhere.
- **No programming words before the name-reveal card.** At most **one short sentence** of explanation per idea.
- Mistakes give hints, never "game over".
- All words and numbers are written in code, never baked into images.

## 3. Tech
- **React + Vite + TypeScript**, static site, no backend, no login.
- **PWA**: web app manifest + service worker (e.g. `vite-plugin-pwa`), offline after first load.
- Progress saved in `localStorage` (with try/catch; the game must still work without it).
- **Vitest** unit tests for the Spellbook code generator and mission data validation.
- Deploy to **GitHub Pages** with a GitHub Actions workflow (`.github/workflows/deploy.yml`). Set Vite `base` to `/lanterns-against-the-dimming/`.

## 4. Folder structure
```
/.kiro/steering/      product.md, tone.md, design.md
/.kiro/specs/         (created by Kiro)
/.kiro/hooks/         grimoire-guard (created in the Agent Hooks panel)
/design/              look-target images (reference only, not shipped)
/public/art/          game art (PNG) – see section 9
/public/audio/        optional soft sounds
/src/components/      UI components
/src/scenes/          Intro, Hallway, Mission1, Mission4, Ending
/src/missions/        mission1.json, mission4.json + schema.ts
/src/spellbook/       code generator (pure functions + tests)
/src/state/           game state (progress, darkness, calm mode)
/android/             LanternMaker.kt (real Compose code shown at the end)
```

## 5. Design tokens (also in steering/design.md)
night `#0E1220`, deepest `#05070D`, panel `#161C30`, line `#2A3352`, lantern `#FFB547`, lantern-deep `#E8892B`, dimming `#3C2A6B` → `#05070D`, smoke accent `#8B6BD9`, parchment `#EFE7D4`, ink `#2A2116`, text `#EEF0F7`, text-dim `#9AA3BD`.
Fonts: **Fraunces** (headings), **Nunito** (body), **JetBrains Mono** (code). Look and feel: match the images in `/design` (rich hand-painted storybook, brass and parchment).

## 6. The core systems

### 6.1 Lantern light (first-person)
- The scene is dark except a soft circle of light around the pointer/finger (CSS radial-gradient mask on a dark overlay). Size ~220px on desktop, ~170px on phone.
- The player's hand holding the lantern (`hand-lantern.png`) sits in the bottom-right corner and gently sways.
- Clickable objects only "appear" (glow outline) when the light passes over them. Keyboard: Tab moves between objects and lights them.
- **Calm mode:** no flicker, no shaking, wider fixed light, soft sounds only.

### 6.2 The Spellbook
- Painted open book (`ui-spellbook.png`) with code written on top in JetBrains Mono.
- **Generated from game state by pure functions** in `/src/spellbook/` (never hard-coded text). Every player action re-renders the code.
- The line linked to the current mistake: smoky purple highlight + small smoke wisp. Correct lines: warm amber glow.
- Desktop: right side of the scene. Phone: a parchment bottom sheet that slides up.

### 6.3 Darkness meter
- A small painted vial (or CSS bar) at the top. Starts at 100%. Completing Mission 1 → 75%, Mission 4 → 50%. (Later missions would take it to 0.)
- Mistakes add a local puff of smoke in the scene, not a meter change.

### 6.4 Ember the moth
- Companion (`ember-idle.png`, animated in code with a hover and a wing flutter) who flies to the area of interest and shows one-sentence hints in a small parchment ribbon. Appears on every scene.

## 7. Scenes and exact text

### Scene 1 · Storybook intro (built in code, NOT a video file)
Four full-screen images shown one by one, each with a slow zoom (Ken Burns), a fade between them, one line of text, ~7 seconds each, a **Skip** button, and **tap to continue**.
1. `intro-1-city-glow.jpg`: "Once, the city glowed all night long."
2. `intro-2-dimming-arrives.jpg`: "Then the Dimming came. It swallows every light it touches."
3. `intro-3-last-workshop.jpg`: "Only one light was left: the old lantern workshop."
4. `intro-4-take-the-lantern.jpg`: "Lanterns can push it back. But first, you must learn how they are made."
Then a title card: **"Haunted Code: The Dimming"**, a button **"Light the first lantern"**, and a **Calm mode** toggle (note: "no flashing, soft sounds").

### Scene 2 · Hallway (the map)
- Background `room-hallway.jpg`. 8 doors. Code adds an amber glow (`ui-door-glow.png` or CSS) to playable doors.
- Doors: 1 "Memory jars" · 2 "Picky jars" · 3 "The dark lantern" · 4 "The repeat machine" · 5 "The recipe card" · 6 "The lantern shelf" · 7 "The shop window" · 8 "The switch that remembers".
- Playable: **1 and 4** (4 unlocks after 1). Others show "This door waits for more light."
- Top: darkness meter + "Missions done X / 8".
- Entering a door: short walk-in transition (zoom toward the door + fade).

### Scene 3 · Mission 1 · Memory jars (hidden term: variable)
- Background `room-bench-dark.jpg` → crossfades to `room-bench-lit.jpg` on success.
- Scroll (Ember brings it): **"The lantern needs 3 oil."**
- Objects: `obj-jar.png` (oil level drawn in code, 0–5) with − and + buttons; lantern (`obj-lantern-weak.png` ↔ `obj-lantern-bright.png`).
- Spellbook: `var oil = N`.
- oil < 3 → lantern weak, smoke leaks, line purple. Hint: **"The lantern looks weak. Is there enough oil?"**
- oil > 3 → oil spills over the jar, line purple. Hint: **"Too much! The oil is spilling."**
- oil = 3 → lantern bright, room lit, line amber, then the reveal card:
  **ITS REAL NAME · "A variable." · "A variable is a labeled jar that holds a value."** Button: **"Back to the hallway"**.

### Scene 4 · Mission 4 · The repeat machine (hidden term: loop)
- Background `room-workshop-dark.jpg` → crossfades to `room-workshop-lit.jpg` on success.
- Scroll: **"The city needs 100 lanterns before midnight."**
- Step 1 (feel the pain): a **"Make one lantern"** button. Each press adds 1 to a lantern counter "Lanterns made: N / 100". After 3 presses, Ember: **"This will take all night… try the machine."** The machine (`obj-machine.png`) starts to glow.
- Step 2: the machine has a dial (number drawn in code, 1–120) with −1/+1 and −10/+10 controls and a **"Pull"** lever.
- Spellbook:
  ```
  var oil = 3
  repeat(N) {
      makeLantern()
  }
  ```
- Pull with N < 100 → counter shows N/100, the city stays with dark windows, `repeat(N)` line purple. For N = 99 the hint is **"One window is still dark. Count again?"**; otherwise **"Only N lanterns. The city needs 100."**
- Pull with N > 100 → **"Too many! Lanterns are piling up on the floor."**, line purple.
- Pull with N = 100 → the whole city lights (crossfade to lit), line amber, reveal card:
  **ITS REAL NAME · "A loop." · "A loop does the same job again and again, so you don't have to."** Button: **"Continue"**.

### Scene 5 · Ending
- Background `end-city-lit.jpg`.
- On the cushion: a phone mockup built in HTML/CSS showing the app **Lantern Maker**: big number **"12"**, "lanterns lit", buttons **"Light 10"** and **"Add oil"**, warning chip **"Oil running low!"** (the buttons work in the mockup).
- Next to it, the Spellbook shows the real code from `/android/LanternMaker.kt` with 3 highlighted lines:
  - `var oil by remember { mutableStateOf(3) }`: "you built this with jars"
  - `repeat(10) { lit++ }`: "you built this with the repeat machine"
  - `var lit by remember { mutableStateOf(0) }`: "the switch that remembers"
- A hint ribbon by the phone: **"Tap 'Light 10' and 'Add oil' on the phone to test the real Jetpack Compose app you built."** (No download button. The Android code is in the `/android` folder of the repo.)
- Closing line: **"You didn't read the docs. You saw the light."**

## 8. Mission data + the `grimoire-guard` hook
- Each mission lives in `/src/missions/missionN.json`, validated by `schema.ts` (id, door number, everyday name, hidden term, scroll text, steps, failure states with hint and highlighted Spellbook line, reveal title + one-sentence line, art file names).
- **Hook `grimoire-guard`** (create in Kiro's Agent Hooks panel):
  - Trigger: a file in `src/missions/` is saved.
  - Action: validate against the schema and reject the mission if any step has no failure state, any failure has no linked Spellbook line, any hint or reveal line is longer than one sentence, or any art file is missing in `/public/art/`.
  - Failure message: **"The Dimming cannot advance without a player mistake. This puzzle is not haunted."**

## 9. Art files (made in Gemini, may arrive while you build)
**Build with placeholders first** (simple CSS shapes with the right size and colors). Load art by these exact file names from `/public/art/` and fall back to the placeholder if a file is missing, so the game always works.

| File | Used in |
|---|---|
| intro-1-city-glow.jpg, intro-2-dimming-arrives.jpg, intro-3-last-workshop.jpg, intro-4-take-the-lantern.jpg | Intro |
| room-hallway.jpg, ui-door-glow.png | Hallway |
| room-bench-dark.jpg, room-bench-lit.jpg | Mission 1 |
| room-workshop-dark.jpg, room-workshop-lit.jpg | Mission 4 |
| obj-jar.png, obj-lantern-weak.png, obj-lantern-bright.png, obj-machine.png, obj-scroll.png | Missions |
| hand-lantern.png, ember-idle.png | Everywhere |
| ui-spellbook.png, ui-banner.png, ui-hint-ribbon.png, ui-reveal-card.png, ui-darkness-vial.png | UI |
| end-city-lit.jpg | Ending |

The art loader finds each image by its base name and accepts .png or .jpg, so a .jpg works until its .png version is ready.

Backgrounds use `object-fit: cover` and keep important content in the center safe area. Objects are positioned in code (percent of the scene), never baked into backgrounds.

## 10. Build order (tasks)
Commit after every task with a clear message. Push at the end of each day.
1. Project setup: Vite + React + TS, folder structure, fonts, tokens, ESLint, Vitest, PWA plugin, GitHub Pages workflow. **Deploy an empty page to confirm the URL works.**
2. Game state (progress, darkness, calm mode, localStorage) + scene router.
3. Lantern light system + hand + placeholder art loader.
4. Spellbook component + code generator + tests.
5. **Mission 4 (full), the best demo moment.**
6. Mission 1 (full).
7. Mission JSON schema + validation tests + the `grimoire-guard` hook.
8. Hallway map + door transitions.
9. Storybook intro + title card + Calm mode.
10. Ending scene + `/android/LanternMaker.kt` + working phone mockup.
11. Ember companion + hints + soft sounds (respect Calm mode and muted autoplay rules).
12. Swap placeholders for real art as files arrive.
13. Phone layout pass (390px), keyboard pass, `prefers-reduced-motion` pass.
14. README: what it is, how to play, how it was built with Kiro (specs, steering, hooks), license, credits. Final deploy.

## 11. Definition of done
- [ ] Public URL works on desktop and phone; installable as a PWA.
- [ ] Intro → Hallway → Mission 1 → Mission 4 → Ending playable start to finish.
- [ ] Every wrong move shows smoke + a purple Spellbook line; every fix shows light + an amber line.
- [ ] No programming words before reveal cards; max one sentence per idea.
- [ ] `/.kiro` folder contains specs, the 3 steering files and the hook.
- [ ] MIT license, README, no trademarks, no secrets in the repo.
- [ ] Unit tests pass.

## 12. Schedule
- **Dec 2 (today):** steering files, spec approved, tasks 1–3.
- **Dec 3:** tasks 4–10.
- **Dec 4:** tasks 11–14, record the demo video, submit before **Dec 4, 2:00 p.m. PT**.
