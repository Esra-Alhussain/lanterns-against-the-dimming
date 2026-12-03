export type ArtExt = 'png' | 'jpg';

/**
 * Backgrounds (intro, room, ending) are .jpg and everything else is .png (plan section 9).
 * The preferred extension is tried first. The other one is the fallback, so a .jpg
 * keeps working until its .png version is ready.
 */
export function extensionOrder(name: string): ArtExt[] {
  const isBackground = /^(intro-|room-|end-)/.test(name);
  return isBackground ? ['jpg', 'png'] : ['png', 'jpg'];
}

export function candidateUrls(name: string, baseUrl: string = import.meta.env.BASE_URL): string[] {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return extensionOrder(name).map((ext) => `${base}art/${name}.${ext}`);
}

const resolved = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();

function probe(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

/** The URL if it is already known, null if the art is missing, undefined if not looked up yet. */
export function cachedArtUrl(name: string): string | null | undefined {
  return resolved.get(name);
}

/** Finds the image by base name. Resolves to null when neither .png nor .jpg exists. */
export function resolveArt(name: string): Promise<string | null> {
  if (resolved.has(name)) return Promise.resolve(resolved.get(name) ?? null);
  const existing = pending.get(name);
  if (existing) return existing;

  const lookup = (async () => {
    for (const url of candidateUrls(name)) {
      if (await probe(url)) return url;
    }
    return null;
  })().then((url) => {
    resolved.set(name, url);
    pending.delete(name);
    return url;
  });

  pending.set(name, lookup);
  return lookup;
}
