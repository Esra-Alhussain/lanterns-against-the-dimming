const KEY = 'lanterns-against-the-dimming:muted';

/** Whether the player turned the sound off last time. */
export function loadMuted(storage: Pick<Storage, 'getItem'> | undefined = safe()): boolean {
  try {
    return storage?.getItem(KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean, storage: Pick<Storage, 'setItem'> | undefined = safe()): void {
  try {
    storage?.setItem(KEY, String(muted));
  } catch {
    // The setting is only a convenience.
  }
}

function safe(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
