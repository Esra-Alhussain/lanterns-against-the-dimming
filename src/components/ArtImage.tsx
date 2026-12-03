import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { cachedArtUrl, resolveArt } from '../art/artLoader';

interface ArtImageProps {
  /** Base name without extension, for example "room-hallway". */
  name: string;
  /** Describes the image for screen readers. Leave empty for decoration. */
  alt?: string;
  /** "cover" for backgrounds, "contain" for objects. */
  fit?: 'cover' | 'contain';
  /** Shown while the image loads and when the file does not exist. */
  placeholder?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const defaultPlaceholder = (
  <div
    aria-hidden="true"
    style={{
      width: '100%',
      height: '100%',
      borderRadius: 12,
      background: 'linear-gradient(160deg, var(--panel), var(--night))',
      border: '1px solid var(--line)',
    }}
  />
);

/** Loads art by base name (.png or .jpg). Falls back to a CSS placeholder if the file is missing. */
export function ArtImage({
  name,
  alt = '',
  fit = 'contain',
  placeholder = defaultPlaceholder,
  className,
  style,
}: ArtImageProps) {
  const [lookup, setLookup] = useState<{ name: string; url: string | null } | null>(() => {
    const url = cachedArtUrl(name);
    return url === undefined ? null : { name, url };
  });

  useEffect(() => {
    let cancelled = false;
    resolveArt(name).then((url) => {
      if (!cancelled) setLookup({ name, url });
    });
    return () => {
      cancelled = true;
    };
  }, [name]);

  const url = lookup?.name === name ? lookup.url : null;

  if (!url) {
    return (
      <div className={className} style={{ width: '100%', height: '100%', ...style }}>
        {placeholder}
      </div>
    );
  }

  return (
    <img
      className={className}
      src={url}
      alt={alt}
      draggable={false}
      style={{ width: '100%', height: '100%', objectFit: fit, display: 'block', ...style }}
    />
  );
}
