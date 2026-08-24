export type ChangelogTranslation = {
  title?: string;
  category?: string;
  audience?: string;
  summary?: string;
  impact?: string;
  ctaLabel?: string;
  body?: string;
};

export type ChangelogEntry = {
  slug: string;
  date: string; // YYYY-MM-DD
  title: string;
  icon: string;
  category?: string;
  audience?: string;
  summary?: string;
  impact?: string;
  ctaLabel?: string;
  ctaHref?: string;
  featured?: boolean;
  priority?: number;
  body: string;
  translations?: Record<string, ChangelogTranslation>;
};
