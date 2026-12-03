import { useEffect, type RefObject } from 'react';
import { useSceneFrame } from './sceneFrameContext';

/** Makes an element react to the lantern light: the scene sets data-lit="true" while the light passes over it. */
export function useLightReaction(ref: RefObject<HTMLElement | null>, enabled = true) {
  const frame = useSceneFrame();
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || !frame) return;
    return frame.register(el);
  }, [ref, frame, enabled]);
}
