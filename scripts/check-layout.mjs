#!/usr/bin/env node
/**
 * Opens the built game in a real browser at several screen sizes, takes screenshots, and checks:
 *   - nothing important overlaps (back button, Darkness meter, goal note, Spellbook, hint, controls)
 *   - nothing is cut off at the edge of the screen
 *   - the Spellbook code and notes are not clipped by their pages
 *
 * Usage:
 *   npm run build
 *   npx vite preview --port 4173        (in another terminal)
 *   node scripts/check-layout.mjs [url] [outputFolder]
 *
 * Needs Microsoft Edge or Google Chrome installed (no browser is downloaded).
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://localhost:4173/lanterns-against-the-dimming/';
const outDir = process.argv[3] ?? 'layout-check';
fs.mkdirSync(outDir, { recursive: true });

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];
const executablePath = BROWSERS.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('Install Google Chrome or Microsoft Edge to run this check.');

const SIZES = [
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'laptop-1366x768', width: 1366, height: 768 },
  { name: 'small-1280x720', width: 1280, height: 720 },
  { name: 'phone-390x844', width: 390, height: 844 },
  { name: 'phone-landscape-844x390', width: 844, height: 390 },
];

const base = { introSeen: true, calmMode: false };
const SCENES = {
  mission1: {
    ...base,
    scene: 'mission1',
    completed: { m1: false, m4: false },
    m1: { oil: 2, revealed: false },
    m4: { made: 0, dial: 1, pulled: null, machineAwake: false, revealed: false },
  },
  mission4: {
    ...base,
    scene: 'mission4',
    completed: { m1: true, m4: false },
    m1: { oil: 3, revealed: true },
    m4: { made: 3, dial: 99, pulled: 99, machineAwake: true, revealed: false },
  },
  hallway: {
    ...base,
    scene: 'hallway',
    completed: { m1: true, m4: false },
    m1: { oil: 3, revealed: true },
    m4: { made: 0, dial: 1, pulled: null, machineAwake: false, revealed: false },
  },
  ending: {
    ...base,
    scene: 'ending',
    completed: { m1: true, m4: true },
    m1: { oil: 3, revealed: true },
    m4: { made: 3, dial: 100, pulled: 100, machineAwake: true, revealed: true },
  },
};

/** The parts that must never overlap each other. */
const PARTS = [
  ['back button', '.corner-button'],
  ['Darkness meter', '.darkness-meter'],
  ['goal note', '.scroll-note'],
  ['Spellbook', '.spellbook-dock'],
  ['Spellbook button', '.spellbook-toggle'],
  ['hint and controls', '.bottom-stack'],
  ['sound button', '.sound-toggle'],
];

const overlap = (a, b) => {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 1 && h > 1 ? Math.round(w * h) : 0;
};

const browser = await chromium.launch({ executablePath, headless: true });
const problems = [];

for (const size of SIZES) {
  for (const [sceneName, saved] of Object.entries(SCENES)) {
    const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: size.width < 700 });
    await context.addInitScript((save) => {
      window.localStorage.setItem('lanterns-against-the-dimming:save:v1', JSON.stringify(save));
      window.localStorage.setItem('lanterns-against-the-dimming:muted', 'true');
    }, saved);
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);

    const report = await page.evaluate((parts) => {
      const boxes = {};
      for (const [label, selector] of parts) {
        const el = document.querySelector(selector);
        if (!el) continue;
        const style = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
        // A bottom sheet that is closed sits below the screen. It is not on screen.
        if (r.top >= window.innerHeight) continue;
        boxes[label] = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, z: style.zIndex };
      }
      const clipped = [];
      for (const [label, selector] of [
        ['Spellbook code', '.spellbook__code'],
        ['Spellbook notes', '.spellbook__captions'],
        ['goal note', '.scroll-note'],
        ['back button', '.corner-button'],
      ]) {
        const el = document.querySelector(selector);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0) continue;
        if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
          clipped.push(`${label} is clipped by its box (${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight})`);
        }
      }
      return { boxes, clipped, width: window.innerWidth, height: window.innerHeight };
    }, PARTS);

    const where = `${size.name} / ${sceneName}`;
    const names = Object.keys(report.boxes);
    for (const label of names) {
      const b = report.boxes[label];
      if (b.left < 0 || b.top < 0 || b.right > report.width + 0.5 || b.bottom > report.height + 0.5) {
        problems.push(`${where}: ${label} is cut off by the screen edge`);
      }
    }
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const area = overlap(report.boxes[names[i]], report.boxes[names[j]]);
        if (area) problems.push(`${where}: ${names[i]} overlaps ${names[j]} (${area} px²)`);
      }
    }
    for (const c of report.clipped) problems.push(`${where}: ${c}`);

    await page.screenshot({ path: path.join(outDir, `${size.name}_${sceneName}.png`) });
    await context.close();
  }
}

await browser.close();

if (problems.length) {
  console.log(`PROBLEMS (${problems.length}):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exitCode = 1;
} else {
  console.log(`No overlaps, no cut-off parts, no clipped code. Screenshots are in ${outDir}/`);
}
