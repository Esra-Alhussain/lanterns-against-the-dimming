import { createContext, useContext } from 'react';

export interface SceneFrameApi {
  /** Registers an object so it glows when the light passes over it. Returns an unregister function. */
  register: (el: HTMLElement) => () => void;
  /** Moves the light to the centre of an element (used for keyboard focus). */
  lightAtElement: (el: HTMLElement) => void;
}

export const SceneFrameContext = createContext<SceneFrameApi | null>(null);

export function useSceneFrame(): SceneFrameApi | null {
  return useContext(SceneFrameContext);
}
