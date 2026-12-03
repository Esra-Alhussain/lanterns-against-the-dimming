# Design: Lanterns Against the Dimming

Implements `requirements.md`. Source of truth: `KIRO-BUILD-PLAN.md`.

## Stack
React + Vite + TypeScript, static. `vite-plugin-pwa` for manifest and service worker. Vitest for unit tests. Plain CSS (CSS variables for the design tokens), no UI library. No router library: scenes are switched from game state.

## Folder layout
```
src/
  main.tsx, App.tsx
  components/   Lantern light, Hand, Spellbook, DarknessMeter, Ember, RevealCard, ArtImage, SceneFrame
  scenes/       Intro, Hallway, Mission1, Mission4, Ending
  missions/     mission1.json, mission4.json, schema.ts, schema.test.ts
  spellbook/    generate.ts (pure functions), generate.test.ts
  state/        gameState.ts (reducer + types), storage.ts, GameContext.tsx
  art/          artLoader.ts (name -> URL, .png/.jpg, fallback)
  audio/        sound.ts
  styles/       tokens.css, global.css
public/art/     game art (jpg and png)
public/audio/   optional sounds
android/        LanternMaker.kt
```

## Game state (`src/state/`)
```ts
type Scene = 'intro' | 'hallway' | 'mission1' | 'mission4' | 'ending';

interface GameState {
  scene: Scene;
  introSeen: boolean;
  completed: { m1: boolean; m4: boolean };
  darkness: number;            // 100, 75 or 50
  calmMode: boolean;
  m1: { oil: number; revealed: boolean };
  m4: { made: number; dial: number; pulled: number | null; machineAwake: boolean; revealed: boolean };
}
```
- A reducer handles actions (`goto`, `setOil`, `makeOne`, `setDial`, `pull`, `completeMission`, `toggleCalm`, `reset`).
- `darkness` is derived from `completed` (100 / 75 / 50), not set freely, so it cannot drift.
- `storage.ts` wraps `localStorage` read and write in try/catch and validates the loaded shape. Anything invalid gives default state.

## Scene router
`App.tsx` renders the component for `state.scene`. The Hallway to mission change uses a short zoom-and-fade wrapper (`SceneTransition`). Door 4 is enabled only when `completed.m1`.

## Lantern light
`SceneFrame` renders the background, the scene children, and a dark overlay div. The overlay uses `radial-gradient(circle at var(--x) var(--y), transparent 0, transparent r*0.4, rgba(5,7,13,.92) r)` with `--x` and `--y` updated from `pointermove` and `touchmove` through `requestAnimationFrame`. Radius is 220px on desktop, 170px under 480px width. Calm mode uses a wider fixed radius and no animation.

Clickable objects are real `<button>` elements. They get a glow when the light center is within their bounding box (hit test on pointer move) or when they have keyboard focus. Tab order follows DOM order, and focus also moves the light to the focused element.

## Spellbook (`src/spellbook/generate.ts`)
Pure functions return structured lines, not strings:
```ts
interface CodeLine { text: string; status: 'normal' | 'ok' | 'error' }
function mission1Code(s: GameState['m1']): CodeLine[]
function mission4Code(s: GameState['m4']): CodeLine[]
function endingCode(): { lines: CodeLine[]; highlights: {line:number; caption:string}[] }
```
- Mission 1: one line `var oil = N`. `error` when N != 3, `ok` when N = 3.
- Mission 4: `var oil = 3`, `repeat(N) {`, `    makeLantern()`, `}`. The `repeat(N)` line is `error` after a pull with N != 100 and `ok` after N = 100. Otherwise `normal`.
- The component maps `status` to CSS: `error` gives a purple highlight and a smoke wisp, `ok` gives an amber glow.
- The ending reads the real Kotlin from `android/LanternMaker.kt` imported as raw text (`?raw`), so the screen and the file cannot differ. Highlight line numbers are found by matching the three known strings.

## Mission data (`src/missions/`)
`schema.ts` exports a TypeScript type, a `validateMission(m, artExists)` function that returns a list of errors, and a `isWithinWordLimit(text, 15)` helper (splits on whitespace, a `{N}` placeholder counts as one word).
```ts
interface Mission {
  id: string; door: number; everydayName: string; hiddenTerm: string;
  scroll: string;
  steps: { id: string; description: string; failures: Failure[] }[];
  reveal: { title: string; line: string; button: string };
  art: string[];                // base names
}
interface Failure { id: string; condition: string; hint: string; spellbookLine: number }
```
Rules enforced (R8): each step has at least one failure, each failure has a `spellbookLine`, each hint and reveal line is at most 15 words, each `art` base name resolves to a file in `public/art/`.

Mission scene logic reads hints and scroll text from the JSON. Conditions (`oil<3`, `oil>3`, `pull<100`, `pull>100`) are evaluated in code. For N = 99 and for N between 1 and 98, the Mission 4 hint text uses a small template (`{N}`) allowed by the schema.

The `grimoire-guard` hook runs the validator through a script `npm run validate:missions` and prints the failure message from the plan.

## Art loader (`src/art/artLoader.ts`)
- `artUrl(baseName)` returns a URL. At startup, `import.meta.glob('/public/art/*.{png,jpg}')` is not used (public files are not bundled). Instead the loader tries `${BASE_URL}art/${name}.png`, then `.jpg`, via an `<img>` `onError` chain, and caches the result.
- `<ArtImage name="room-hallway" fallback={<Placeholder .../>} />` renders the image or a CSS placeholder of the same size and a token color.
- Backgrounds use `object-fit: cover`. Objects use percent-based absolute positions defined per scene in a layout map (`{ x, y, w }` in %).
- The validator uses a Node-side check of `public/art/` by base name.

## Scenes
- **Intro:** array of 4 `{image, text}`. A timer (7 s) and tap advance the index. Ken Burns is a CSS keyframe `scale(1) -> scale(1.08)` and a cross-fade. Skip jumps to the title card. The title card holds the Calm toggle and "Light the first lantern" which goes to the Hallway. Reduced motion removes zoom.
- **Hallway:** 8 door hotspots positioned in percent. Playable doors get the glow (`ui-door-glow` or a CSS radial). Locked doors show "This door waits for more light." in the Ember ribbon.
- **Mission 4:** step 1 shows the "Make one lantern" button and counter. After 3 presses the machine wakes and the dial and Pull lever appear. Pull compares N with 100 and sets `pulled`.
- **Mission 1:** jar, −/+ buttons, and the lantern swap, all driven by `oil`.
- **Ending:** phone mockup component with its own local state (`lit`, `oil`), the Spellbook with highlights, the GitHub link, and the closing line.

## Reveal card
`RevealCard` shows "ITS REAL NAME", the title, a reveal line of at most 15 words, and a single button. It is the only place programming words appear. It is rendered only when the mission's success condition holds.

## Ember and sound
`Ember` is an absolutely positioned component with one image (`ember-idle`). The flying look is done in code: a gentle hover plus a quick wing flutter (CSS, off in calm mode and under reduced motion). It moves to a target (percent coordinates) with a CSS transition and shows the current hint in the ribbon (`ui-hint-ribbon`). Hints are queued so only one shows at a time. `sound.ts` creates `Audio` elements lazily after the first user gesture and does nothing if the files are missing or calm mode demands softer volume.

## Responsive and accessibility
- Desktop: scene and Spellbook side by side. Under 700px: the Spellbook becomes a bottom sheet toggled by a button.
- Min width 390px. Touch events drive the light.
- `prefers-reduced-motion` and calm mode both turn off sway, zoom, flicker and shake via a `data-motion="off"` attribute on the root.
- All controls are `<button>`s with visible `:focus-visible` outlines.

## Deployment
`vite.config.ts` sets `base: '/lanterns-against-the-dimming/'`. `.github/workflows/deploy.yml` runs install, test, build, and uploads `dist` using the official Pages actions.

## Testing
- `generate.test.ts`: every state gives the expected lines and statuses.
- `schema.test.ts`: valid missions pass. Each broken rule (no failure, no line link, over 15 words, missing art) fails with a clear error. Both real mission files pass.
- Reducer tests: darkness values, door 4 locking, storage fallback.

## Risks
- `obj-*` art does not exist yet. Placeholders cover it until the files arrive (task 12).
- Delivering by Dec 4 is tight, so the order of tasks protects the best demo moment first (Mission 4).
