import { useCallback, useEffect, useMemo, useRef, type PointerEvent, type ReactNode } from 'react';
import { useGame } from '../state/GameContext';
import { AmbientFog, DustInLight, SmokeWisps } from './AmbientFx';
import { ArtImage } from './ArtImage';
import { Hand } from './Hand';
import { GLOW_REACH, circleTouchesRect, lightDiameter } from './lightMath';
import { FOLLOW_SECONDS, SWING_SECONDS, flickerAt, followFactor, swingFor } from './lightMotion';
import { SceneFrameContext, type SceneFrameApi } from './sceneFrameContext';
import { useReducedMotion } from './useReducedMotion';
import './SceneFrame.css';
import './ui.css';
import './gameFeel.css';
import './ambient.css';

interface SceneFrameProps {
  /** Base name of the background art, for example "room-bench-dark". */
  background: string;
  children?: ReactNode;
  /** Base name of the lit version of the room. It fades in over the dark one when `lit` is true. */
  litBackground?: string;
  /** When true the lit room fades in and the darkness fades away. */
  lit?: boolean;
  /**
   * Things placed by percent of the picture that stay visible above the darkness
   * (for example door glows and brass buttons). They line up with the painted art.
   */
  stageOverlay?: ReactNode;
  /** Navigation controls drawn above the darkness, placed by the edges of the screen. */
  corner?: ReactNode;
  /** Set to false for scenes that are fully lit (for example the ending). */
  dark?: boolean;
  /** Set to false to hide the lantern hand. */
  hand?: boolean;
  /** How much fog drifts along the floor, from 0 (none) to 1 (full). */
  fog?: number;
  /** Set to false to switch off fog, smoke, dust and the flicker (the door editor does this). */
  ambient?: boolean;
}

interface Pos {
  x: number;
  y: number;
}

/**
 * Full-screen scene: background art, objects, a dark overlay with a soft circle of light,
 * and the hand holding the lantern.
 *
 * The hand moves with the pointer and lags a little behind it, like a real hand holding a lantern.
 * The light shines from the lantern, so it lags behind the pointer in the same way.
 *
 * Everything placed by percent (background, objects, doors) sits on a "stage" with the same
 * shape as the art, so it lines up with the painting at every window size.
 */
export function SceneFrame({
  background,
  litBackground,
  lit = false,
  children,
  stageOverlay,
  corner,
  dark = true,
  hand = true,
  fog = 1,
  ambient = true,
}: SceneFrameProps) {
  const { state } = useGame();
  const calm = state.calmMode;
  const reduced = useReducedMotion();
  const motionOn = !calm && !reduced;

  const frameRef = useRef<HTMLDivElement>(null);
  const objects = useRef(new Set<HTMLElement>());
  const target = useRef<Pos>({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0, swing: 0 });
  const placed = useRef(false);
  const calmRef = useRef(calm);
  const motionRef = useRef(motionOn);
  const rafRef = useRef(0);
  const lastTime = useRef(0);
  const lastLitAt = useRef<Pos>({ x: -9999, y: -9999 });

  /** Writes the lantern position to CSS and lights up the objects it touches. */
  const apply = useCallback((seconds: number) => {
    const el = frameRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const { x, y, swing } = current.current;
    const baseRadius = lightDiameter(box.width, calmRef.current) / 2;
    const radius = baseRadius * (motionRef.current ? flickerAt(seconds) : 1);

    el.style.setProperty('--light-x', `${x}px`);
    el.style.setProperty('--light-y', `${y}px`);
    el.style.setProperty('--light-r', `${radius}px`);
    el.style.setProperty('--frame-w', `${box.width}px`);
    el.style.setProperty('--frame-h', `${box.height}px`);
    el.style.setProperty('--hand-tilt', `${motionRef.current ? swing : 0}deg`);

    // Only test the objects when the lantern has really moved.
    const moved = Math.hypot(x - lastLitAt.current.x, y - lastLitAt.current.y) > 0.4;
    if (!moved) return;
    lastLitAt.current = { x, y };
    for (const obj of objects.current) {
      const r = obj.getBoundingClientRect();
      obj.dataset.lit = String(
        circleTouchesRect(x, y, baseRadius * GLOW_REACH, {
          left: r.left - box.left,
          top: r.top - box.top,
          right: r.right - box.left,
          bottom: r.bottom - box.top,
        }),
      );
    }
  }, []);

  const applyOnce = useCallback(() => {
    if (rafRef.current === 0) {
      rafRef.current = requestAnimationFrame((now) => {
        rafRef.current = 0;
        apply(now / 1000);
      });
    }
  }, [apply]);

  const moveLight = useCallback(
    (clientX: number, clientY: number) => {
      const el = frameRef.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      target.current = { x: clientX - box.left, y: clientY - box.top };
      // Without motion the lantern jumps straight to the pointer.
      if (!motionRef.current) {
        current.current = { x: target.current.x, y: target.current.y, swing: 0 };
        applyOnce();
      }
    },
    [applyOnce],
  );

  // Calm mode and reduced motion: no lag, no swing, no flicker.
  useEffect(() => {
    calmRef.current = calm;
    motionRef.current = motionOn;
    if (!motionOn) {
      current.current = { ...target.current, swing: 0 };
    }
    lastLitAt.current = { x: -9999, y: -9999 };
    applyOnce();
  }, [calm, motionOn, applyOnce]);

  // The animation loop: the lantern eases toward the pointer, swings, and the light flickers.
  useEffect(() => {
    if (!motionOn) return;
    let id = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, lastTime.current ? (now - lastTime.current) / 1000 : 0.016);
      lastTime.current = now;
      if (dt > 0) {
        const c = current.current;
        const t = target.current;
        const before = c.x;
        const a = followFactor(dt, FOLLOW_SECONDS);
        c.x += (t.x - c.x) * a;
        c.y += (t.y - c.y) * a;
        const speedX = (c.x - before) / dt;
        c.swing += (swingFor(speedX) - c.swing) * followFactor(dt, SWING_SECONDS);
        apply(now / 1000);
      }
      id = requestAnimationFrame(tick);
    };
    lastTime.current = 0;
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [motionOn, apply]);

  // Start in the middle, and keep the lantern inside the frame when the window changes.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const place = () => {
      const box = el.getBoundingClientRect();
      if (!placed.current) {
        placed.current = true;
        target.current = { x: box.width / 2, y: box.height / 2 };
        current.current = { x: box.width / 2, y: box.height / 2, swing: 0 };
      } else {
        target.current = {
          x: Math.min(target.current.x, box.width),
          y: Math.min(target.current.y, box.height),
        };
      }
      lastLitAt.current = { x: -9999, y: -9999 };
      applyOnce();
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [applyOnce]);

  const api = useMemo<SceneFrameApi>(
    () => ({
      register: (obj) => {
        objects.current.add(obj);
        lastLitAt.current = { x: -9999, y: -9999 };
        applyOnce();
        return () => {
          objects.current.delete(obj);
        };
      },
      lightAtElement: (obj) => {
        const r = obj.getBoundingClientRect();
        moveLight(r.left + r.width / 2, r.top + r.height / 2);
      },
    }),
    [moveLight, applyOnce],
  );

  const onPointer = (e: PointerEvent<HTMLDivElement>) => moveLight(e.clientX, e.clientY);

  return (
    <SceneFrameContext.Provider value={api}>
      <div ref={frameRef} className="scene-frame" onPointerMove={onPointer} onPointerDown={onPointer}>
        <div className="stage stage--back">
          <ArtImage
            name={background}
            fit="cover"
            placeholder={<div className="scene-frame__placeholder" />}
          />
          {litBackground && (
            <div className="scene-frame__lit" data-on={lit}>
              <ArtImage
                name={litBackground}
                fit="cover"
                placeholder={<div className="scene-frame__placeholder scene-frame__placeholder--lit" />}
              />
            </div>
          )}
          {ambient && <AmbientFog amount={fog} />}
        </div>
        {ambient && <SmokeWisps amount={fog} />}
        <div className="stage stage--content">{children}</div>
        {dark && <div className="scene-frame__dark" data-lit={lit} aria-hidden="true" />}
        {ambient && <DustInLight />}
        <div className="stage stage--overlay">{stageOverlay}</div>
        {hand && <Hand />}
        {ambient && <div className="scene-flicker" aria-hidden="true" />}
        {corner}
      </div>
    </SceneFrameContext.Provider>
  );
}
