import { useCallback, useEffect, useMemo, useRef, type PointerEvent, type ReactNode } from 'react';
import { useGame } from '../state/GameContext';
import { ArtImage } from './ArtImage';
import { Hand } from './Hand';
import { GLOW_REACH, circleTouchesRect, lightDiameter } from './lightMath';
import { SceneFrameContext, type SceneFrameApi } from './sceneFrameContext';
import './SceneFrame.css';

interface SceneFrameProps {
  /** Base name of the background art, for example "room-bench-dark". */
  background: string;
  children?: ReactNode;
  /** Navigation controls drawn above the darkness, such as a CornerButton. */
  corner?: ReactNode;
  /** Set to false for scenes that are fully lit (for example the ending). */
  dark?: boolean;
}

/**
 * Full-screen scene: background art, objects, a dark overlay with a soft circle of light
 * that follows the pointer or finger, and the lantern hand in the bottom-right corner.
 */
export function SceneFrame({ background, children, corner, dark = true }: SceneFrameProps) {
  const { state } = useGame();
  const calm = state.calmMode;

  const frameRef = useRef<HTMLDivElement>(null);
  const objects = useRef(new Set<HTMLElement>());
  const light = useRef({ x: 0, y: 0, placed: false });
  const frame = useRef(0);
  const calmRef = useRef(calm);

  const apply = useCallback(() => {
    frame.current = 0;
    const el = frameRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const diameter = lightDiameter(box.width, calmRef.current);
    const radius = diameter / 2;
    const { x, y } = light.current;

    el.style.setProperty('--light-x', `${x}px`);
    el.style.setProperty('--light-y', `${y}px`);
    el.style.setProperty('--light-r', `${radius}px`);

    for (const obj of objects.current) {
      const r = obj.getBoundingClientRect();
      const lit = circleTouchesRect(x, y, radius * GLOW_REACH, {
        left: r.left - box.left,
        top: r.top - box.top,
        right: r.right - box.left,
        bottom: r.bottom - box.top,
      });
      obj.dataset.lit = String(lit);
    }
  }, []);

  const schedule = useCallback(() => {
    if (frame.current === 0) frame.current = requestAnimationFrame(apply);
  }, [apply]);

  const moveLight = useCallback(
    (clientX: number, clientY: number) => {
      const el = frameRef.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      light.current = { x: clientX - box.left, y: clientY - box.top, placed: true };
      schedule();
    },
    [schedule],
  );

  // Calm mode changes the light size right away.
  useEffect(() => {
    calmRef.current = calm;
    schedule();
  }, [calm, schedule]);

  // Start in the middle and keep the light inside the frame when the window changes.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const place = () => {
      const box = el.getBoundingClientRect();
      if (!light.current.placed) {
        light.current = { x: box.width / 2, y: box.height / 2, placed: true };
      } else {
        light.current = {
          ...light.current,
          x: Math.min(light.current.x, box.width),
          y: Math.min(light.current.y, box.height),
        };
      }
      schedule();
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [schedule]);

  const api = useMemo<SceneFrameApi>(
    () => ({
      register: (obj) => {
        objects.current.add(obj);
        schedule();
        return () => {
          objects.current.delete(obj);
        };
      },
      lightAtElement: (obj) => {
        const r = obj.getBoundingClientRect();
        moveLight(r.left + r.width / 2, r.top + r.height / 2);
      },
    }),
    [moveLight, schedule],
  );

  const onPointer = (e: PointerEvent<HTMLDivElement>) => moveLight(e.clientX, e.clientY);

  return (
    <SceneFrameContext.Provider value={api}>
      <div
        ref={frameRef}
        className="scene-frame"
        onPointerMove={onPointer}
        onPointerDown={onPointer}
      >
        <div className="scene-frame__background">
          <ArtImage
            name={background}
            fit="cover"
            placeholder={<div className="scene-frame__placeholder" />}
          />
        </div>
        <div className="scene-frame__content">{children}</div>
        {dark && <div className="scene-frame__dark" aria-hidden="true" />}
        {corner}
        <Hand />
      </div>
    </SceneFrameContext.Provider>
  );
}
