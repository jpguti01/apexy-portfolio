import type { ShareChannel } from './short-link';

export interface CaptionInput {
  kind: 'blog' | 'recipe' | 'workout' | 'portfolio' | 'profile' | 'lesson' | 'short';
  title: string;
  doctorName: string;
  specialty: string | null;
  shortUrl: string;
  /** Derivado de tags audience:* ou fallback 'apexy' (ver derivePrimaryHashtag) */
  primaryHashtag?: string;
}

type CaptionChannel = Exclude<ShareChannel, 'native' | 'download_image'>;

const TEMPLATES: Record<CaptionChannel, (i: CaptionInput) => string> = {
  instagram: (i) => {
    const hashtags = [
      i.primaryHashtag ?? 'apexy',
      i.specialty?.toLowerCase().replace(/\s+/g, ''),
      'saude',
    ]
      .filter(Boolean)
      .map((h) => `#${h}`)
      .join(' ');
    return `${i.title}\n\nNovo conteúdo no meu canal. Link na bio:\n${i.shortUrl}\n\n${hashtags}`;
  },
  whatsapp: (i) =>
    `Acabei de publicar isso, acho que vai te interessar:\n\n${i.title}\n\n${i.shortUrl}`,
  linkedin: (i) => {
    const hashtags = ['nutricao', i.specialty?.toLowerCase().replace(/\s+/g, '')]
      .filter(Boolean)
      .map((h) => `#${h}`)
      .join(' ');
    return `Compartilho um novo material clínico — ${i.title}.\n\n→ ${i.shortUrl}\n\n${hashtags}`;
  },
  x: (i) => `${i.title}\n\n${i.shortUrl}`,
  copy_link: (i) => i.shortUrl,
};

export function buildCaptions(input: CaptionInput): Record<CaptionChannel, string> {
  return {
    instagram: TEMPLATES.instagram(input),
    whatsapp: TEMPLATES.whatsapp(input),
    linkedin: TEMPLATES.linkedin(input),
    x: TEMPLATES.x(input),
    copy_link: TEMPLATES.copy_link(input),
  };
}

/**
 * Deriva primaryHashtag a partir de tags do post.
 * Preferência: primeira tag com prefix 'audience:' (ex: 'audience:cutting' → 'cutting').
 * Fallback: 'apexy'.
 */
export function derivePrimaryHashtag(tagSlugs: string[] | undefined | null): string {
  if (!tagSlugs?.length) return 'apexy';
  const audience = tagSlugs.find((t) => t.startsWith('audience:'));
  if (audience) return audience.slice('audience:'.length);
  return 'apexy';
}
