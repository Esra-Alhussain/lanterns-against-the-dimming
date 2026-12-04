# Tasks: Lanterns Against the Dimming

Order follows section 10 of `KIRO-BUILD-PLAN.md` exactly. Commit after every task with a clear message. Push at the end of each day.

- [x] 1. Project setup
  - Create Vite + React + TypeScript project, folder structure, fonts (Fraunces, Nunito, JetBrains Mono), design tokens CSS, ESLint, Vitest, `vite-plugin-pwa`.
  - Set Vite `base` to `/lanterns-against-the-dimming/`.
  - Add `.github/workflows/deploy.yml` for GitHub Pages.
  - Deploy an empty page and confirm the public URL works.
  - _Requirements: R1, R14.1_

- [x] 2. Game state and scene router
  - [x] 2.1 Define `GameState`, reducer and actions (progress, darkness, calm mode, mission values).
  - [x] 2.2 Add `storage.ts` with `localStorage` in try/catch and shape validation.
  - [x] 2.3 Add scene router in `App.tsx` with stub scenes.
  - [x] 2.4 Write reducer and storage tests (darkness 100/75/50, door 4 lock, bad data fallback).
  - _Requirements: R2_

- [x] 3. Lantern light system, hand and placeholder art loader
  - [x] 3.1 Build `SceneFrame` with dark overlay and pointer/touch light circle (220px desktop, 170px phone).
  - [x] 3.2 Add object glow on light hit and on keyboard focus.
  - [x] 3.3 Add the swaying `hand-lantern` in the bottom-right.
  - [x] 3.4 Build `artLoader` and `ArtImage` (base name, `.png` then `.jpg`, CSS placeholder fallback).
  - [x] 3.5 Add calm mode and `prefers-reduced-motion` handling for the light and hand.
  - _Requirements: R3, R13, R14.3_

- [x] 4. Spellbook component, code generator and tests
  - [x] 4.1 Write pure generators in `src/spellbook/generate.ts` for Mission 1, Mission 4 and the ending.
  - [x] 4.2 Build the `Spellbook` component (book art, JetBrains Mono, purple error line with smoke wisp, amber ok line).
  - [x] 4.3 Add desktop side layout and phone bottom sheet.
  - [x] 4.4 Write `generate.test.ts`.
  - _Requirements: R4_

- [x] 5. Mission 4 (full), the best demo moment
  - [x] 5.1 Build the scene: scroll, "Make one lantern" counter, Ember hint after 3 presses, machine glow.
  - [x] 5.2 Add dial (1 to 120) with −1/+1/−10/+10 and the Pull lever.
  - [x] 5.3 Handle N < 100 (including N = 99 hint), N from 101 to 120, and N = 100 with city crossfade.
  - [x] 5.4 Add `RevealCard` ("A loop.") and the "Continue" action that sets darkness to 50%.
  - [x] 5.5 Add the darkness meter and local smoke puffs on mistakes.
  - _Requirements: R5, R6_

- [x] 6. Mission 1 (full)
  - [x] 6.1 Build the scene: scroll, jar with oil 0 to 5, − and + buttons, lantern weak and bright.
  - [x] 6.2 Handle oil < 3, oil > 3 (spill) and oil = 3 (room crossfade).
  - [x] 6.3 Reveal card ("A variable.") and "Back to the hallway" that sets darkness to 75%.
  - _Requirements: R5, R7_

- [x] 7. Mission JSON schema, validation tests and `grimoire-guard` hook
  - [x] 7.1 Write `schema.ts` with the `Mission` type, `validateMission` and `isWithinWordLimit`.
  - [x] 7.2 Move Mission 1 and Mission 4 text into `mission1.json` and `mission4.json` and read them in the scenes.
  - [x] 7.3 Write `schema.test.ts` for each rule and for both real missions.
  - [x] 7.4 Add `npm run validate:missions` and create the `grimoire-guard` hook in `.kiro/hooks/` (trigger: save in `src/missions/`; failure message from the plan).
  - _Requirements: R8_

- [x] 8. Hallway map and door transitions
  - [x] 8.1 Build the hallway with 8 named doors, door glow, and "Missions done X / 8".
  - [x] 8.2 Make doors 1 and 4 playable (4 unlocks after 1) and show "This door waits for more light." on the others.
  - [x] 8.3 Add the zoom-and-fade walk-in transition.
  - _Requirements: R9_

- [x] 9. Storybook intro, title card and Calm mode
  - [x] 9.1 Build the four-image intro with Ken Burns zoom, fades, ~7 s timing, tap to continue and Skip.
  - [x] 9.2 Build the title card with "Light the first lantern" and the Calm mode toggle and note.
  - _Requirements: R10, R3.5_

- [x] 10. Ending scene, `/android/LanternMaker.kt` and working phone mockup
  - [x] 10.1 Write `android/LanternMaker.kt` with real Jetpack Compose code containing the three highlighted lines.
  - [x] 10.2 Build the phone mockup with working "Light 10" and "Add oil" buttons and the "Oil running low!" chip.
  - [x] 10.3 Show the Kotlin file in the Spellbook with three highlighted, captioned lines.
  - [x] 10.4 Add the "Get the real Android project" link and the closing line.
  - _Requirements: R11_

- [x] 11. Ember companion, hints and soft sounds
  - [x] 11.1 Build `Ember` from the idle image with a code-made hover and wing flutter, movement to the area of interest and the hint ribbon.
  - [x] 11.2 Connect hints from the mission JSON and the locked-door message.
  - [x] 11.3 Add soft sounds that start after a user gesture and respect calm mode.
  - _Requirements: R12_

- [ ] 12. Swap placeholders for real art as files arrive (done for everything that has arrived; only `obj-scroll` is still missing)
  - Check each file in section 9 against `public/art/`. Missing today: all `obj-*` files. Convert or add `.png` versions as they arrive. Confirm there are no text baked into images.
  - _Requirements: R13_

- [x] 13. Phone, keyboard and reduced-motion pass
  - [x] 13.1 Check every scene at 390px wide.
  - [x] 13.2 Check Tab order, focus rings and keyboard operation of every control.
  - [x] 13.3 Check `prefers-reduced-motion` and calm mode for all motion.
  - _Requirements: R14_

- [x] 14. README and final deploy
  - Write README (what it is, how to play, how it was built with Kiro, license, credits).
  - Run the Definition of done checklist, confirm tests pass, push, and confirm the public URL and PWA install.
  - _Requirements: R15, R1_
