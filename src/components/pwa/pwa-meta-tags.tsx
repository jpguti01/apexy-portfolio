import { SPLASH_TAGS } from '@/lib/pwa/_splash-tags';

export function PwaMetaTags() {
  return (
    <>
      {SPLASH_TAGS.map((entry, i) => (
        <link
          key={i}
          rel="apple-touch-startup-image"
          media={entry.media}
          href={entry.href}
        />
      ))}
    </>
  );
}
