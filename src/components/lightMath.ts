export const LIGHT_SIZE_DESKTOP = 220;
export const LIGHT_SIZE_PHONE = 170;
export const PHONE_MAX_WIDTH = 480;
export const CALM_LIGHT_FACTOR = 1.5;
/** An object glows when the light reaches this share of its radius. */
export const GLOW_REACH = 0.8;

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Light diameter in px: about 220 on desktop, about 170 on phone, wider in calm mode. */
export function lightDiameter(frameWidth: number, calm: boolean): number {
  const base = frameWidth < PHONE_MAX_WIDTH ? LIGHT_SIZE_PHONE : LIGHT_SIZE_DESKTOP;
  return calm ? base * CALM_LIGHT_FACTOR : base;
}

/** True when a circle touches or overlaps a rectangle. */
export function circleTouchesRect(cx: number, cy: number, radius: number, rect: Rect): boolean {
  const nearestX = Math.min(Math.max(cx, rect.left), rect.right);
  const nearestY = Math.min(Math.max(cy, rect.top), rect.bottom);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}
