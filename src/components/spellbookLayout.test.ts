/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/components/Spellbook.css', 'utf8');

/** The declarations inside the first rule that has exactly this selector. */
function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start, `missing rule ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start));
}

const percent = (block: string, property: string): number => {
  const match = block.match(new RegExp(`${property}:\\s*([\\d.]+)%`));
  expect(match, `${property} is missing`).not.toBeNull();
  return Number(match![1]);
};

describe('Spellbook in the ending (real app code)', () => {
  it('keeps the code strictly inside the left page', () => {
    const code = rule('.spellbook--fit .spellbook__code');
    expect(code).toContain('overflow: hidden');
    // The crease is at about 50% of the book. The code must end before it.
    expect(percent(code, 'left') + percent(code, 'width')).toBeLessThanOrEqual(49);
    // And above the bottom edge of the page (about 68%).
    expect(percent(code, 'top') + percent(code, 'height')).toBeLessThanOrEqual(68);
  });

  it('scales the code to the page, in width and in height', () => {
    const code = rule('.spellbook--fit .spellbook__code');
    expect(code).toContain('var(--chars)');
    expect(code).toContain('var(--lines)');
  });

  it('keeps the notes strictly inside the right page, away from the crease', () => {
    const notes = rule('.spellbook--fit .spellbook__captions');
    expect(notes).toContain('overflow: hidden');
    expect(percent(notes, 'left')).toBeGreaterThanOrEqual(58);
    expect(percent(notes, 'left') + percent(notes, 'width')).toBeLessThanOrEqual(84);
    expect(percent(notes, 'top') + percent(notes, 'height')).toBeLessThanOrEqual(68);
  });

  it('sizes the notes with the book, so they always fit', () => {
    expect(rule('.spellbook--fit .spellbook__captions')).toMatch(/font-size:\s*max\(\d+px,\s*[\d.]+cqw\)/);
  });
});

describe('Ending screen', () => {
  const ending = readFileSync('src/scenes/Ending.tsx', 'utf8');

  it('has no "Get the real Android project" button', () => {
    expect(ending).not.toContain('android-link');
    expect(ending).not.toContain('Get the real Android project');
  });

  it('shows the hint about the phone', () => {
    expect(ending).toContain('ENDING_TEXT.phoneHint');
  });
});

describe('Back button margin', () => {
  it('keeps at least 24px from the left edge', () => {
    const sceneCss = readFileSync('src/components/SceneFrame.css', 'utf8');
    expect(sceneCss).toMatch(/\.corner-button \{[^}]*left:\s*max\(24px/);
  });
});
