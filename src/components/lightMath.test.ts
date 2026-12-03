import { describe, expect, it } from 'vitest';
import { circleTouchesRect, lightDiameter } from './lightMath';

describe('lightDiameter', () => {
  it('is 360 on desktop and 260 on phone', () => {
    expect(lightDiameter(1280, false)).toBe(360);
    expect(lightDiameter(390, false)).toBe(260);
  });

  it('is wider in calm mode', () => {
    expect(lightDiameter(1280, true)).toBeGreaterThan(360);
    expect(lightDiameter(390, true)).toBeGreaterThan(260);
  });
});

describe('circleTouchesRect', () => {
  const rect = { left: 100, top: 100, right: 200, bottom: 200 };

  it('is true when the centre is inside the rectangle', () => {
    expect(circleTouchesRect(150, 150, 5, rect)).toBe(true);
  });

  it('is true when the circle edge reaches the rectangle', () => {
    expect(circleTouchesRect(80, 150, 25, rect)).toBe(true);
  });

  it('is false when the circle is too far away', () => {
    expect(circleTouchesRect(50, 150, 25, rect)).toBe(false);
  });

  it('measures the corner distance diagonally', () => {
    expect(circleTouchesRect(80, 80, 25, rect)).toBe(false);
    expect(circleTouchesRect(80, 80, 30, rect)).toBe(true);
  });
});
