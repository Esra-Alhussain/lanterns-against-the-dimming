/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every style file in src/, read as text (they are read from the disk, because the test
// tool does not give out the text of a .css import).
const files: Record<string, string> = {};
const walk = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.css')) files['/' + full.replace(/\\/g, '/')] = readFileSync(full, 'utf8');
  }
};
walk('src');
describe('reduced motion', () => {
  it('finds the style files', () => {
    expect(Object.keys(files).length).toBeGreaterThan(8);
  });

  it('gives every style file that animates a way to turn the motion off', () => {
    const problems: string[] = [];
    for (const [path, css] of Object.entries(files)) {
      const animates = /animation\s*:/.test(css) || /@keyframes/.test(css);
      if (!animates) continue;
      // Either the system setting (prefers-reduced-motion) or Calm mode (data-motion='off').
      const handlesReduced = /prefers-reduced-motion/.test(css);
      const handlesCalm = /data-motion=.off./.test(css);
      if (!handlesReduced) problems.push(`${path}: no prefers-reduced-motion rule`);
      if (!handlesCalm && !/ending|SpellbookDock|PhoneMockup/.test(path)) {
        problems.push(`${path}: no Calm mode (data-motion) rule`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('has one global rule that stops all animation for reduced motion', () => {
    const global = files['/src/styles/global.css'];
    expect(global).toMatch(/prefers-reduced-motion: reduce/);
    expect(global).toMatch(/animation-duration:\s*0\.001ms/);
  });
});

describe('phone layout', () => {
  const phone = files['/src/styles/phone.css'];

  it('fits the whole painting on a portrait screen', () => {
    expect(phone).toMatch(/max-aspect-ratio:\s*1\/1/);
    expect(phone).toMatch(/width:\s*100cqw/);
  });

  it('has a small-screen section at 700px', () => {
    expect(phone).toMatch(/max-width:\s*700px/);
  });

  it('makes the buttons at least 44px tall for fingers', () => {
    expect(phone).toMatch(/min-height:\s*44px/);
  });
});
