import { useEffect, useRef, useState } from 'react';
import { waitBeforeShowing } from './hintQueue';

/**
 * Shows hints one at a time. A new hint waits until the one on screen has been up long enough
 * to read. If several come in a row, only the latest one is shown.
 */
export function useQueuedHint(hint: string | null): string | null {
  const [shown, setShown] = useState<string | null>(hint);
  const shownAt = useRef<number | null>(null);

  useEffect(() => {
    // A hint that was there from the start counts as shown from now.
    if (shown !== null && shownAt.current === null) shownAt.current = performance.now();
    if (hint === shown) return;
    const wait = waitBeforeShowing(shownAt.current, performance.now());
    const id = window.setTimeout(() => {
      shownAt.current = hint === null ? null : performance.now();
      setShown(hint);
    }, wait);
    return () => window.clearTimeout(id);
  }, [hint, shown]);

  return shown;
}
