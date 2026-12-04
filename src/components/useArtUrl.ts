import { useEffect, useState } from 'react';
import { cachedArtUrl, resolveArt } from '../art/artLoader';

/** The URL of an art file found by base name (.png or .jpg), or null while loading or when it is missing. */
export function useArtUrl(name: string): string | null {
  const [found, setFound] = useState<{ name: string; url: string | null } | null>(() => {
    const url = cachedArtUrl(name);
    return url === undefined ? null : { name, url };
  });

  useEffect(() => {
    let cancelled = false;
    resolveArt(name).then((url) => {
      if (!cancelled) setFound({ name, url });
    });
    return () => {
      cancelled = true;
    };
  }, [name]);

  return found?.name === name ? found.url : null;
}
