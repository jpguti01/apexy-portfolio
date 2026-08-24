import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WhatsNewModal } from './whats-new-modal';
import type { ChangelogEntry } from '@/lib/changelog/types';

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (namespace?: string) => {
    const messages: Record<string, string> = {
      'help.whats_new_modal.title': "What's New",
      'help.whats_new_modal.subtitle': 'Important Apexy product updates in one place.',
      'help.whats_new_modal.close': 'Close',
      'help.whats_new_modal.empty': 'No updates yet.',
      'help.whats_new_modal.featured': 'Featured update',
      'help.whats_new_modal.timeline': 'Timeline',
      'help.whats_new_modal.latest': 'Latest',
      'help.whats_new_modal.impact': 'Impact',
    };

    return (key: string, params?: Record<string, unknown>) => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      if (fullKey === 'help.whats_new_modal.count') return `${params?.count ?? 0} updates`;
      return messages[fullKey] ?? fullKey;
    };
  },
}));

const ENTRIES: ChangelogEntry[] = [
  {
    slug: 'b',
    date: '2026-06-25',
    title: 'Central de novidades',
    icon: 'megaphone',
    category: 'Comunicacao',
    audience: 'Todos os usuarios',
    summary: 'Resumo em portugues',
    impact: 'Impacto em portugues',
    ctaLabel: 'Abrir ajuda',
    ctaHref: '/ajuda',
    featured: true,
    body: '**Corpo** em portugues',
    translations: {
      en: {
        title: "What's New hub redesigned",
        category: 'Communication',
        audience: 'All users',
        summary: 'The update center now highlights product changes.',
        impact: 'Every user can see important releases from the help menu.',
        ctaLabel: 'Open help',
        body: '**Release notes** now explain what changed and where to go next.',
      },
    },
  },
  { slug: 'a', date: '2026-04-25', title: 'Light theme', icon: 'palette', body: 'Body markdown.' },
];

describe('WhatsNewModal', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <WhatsNewModal open={false} onClose={() => {}} entries={ENTRIES} onMarkSeen={() => {}} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders localized entries with release details when open', () => {
    render(
      <WhatsNewModal open onClose={() => {}} entries={ENTRIES} onMarkSeen={() => {}} />,
    );
    expect(screen.getByText("What's New")).toBeInTheDocument();
    expect(screen.getAllByText("What's New hub redesigned")).toHaveLength(2);
    expect(screen.getByText('Light theme')).toBeInTheDocument();
    expect(screen.getAllByText('The update center now highlights product changes.')).toHaveLength(2);
    expect(screen.getByText('Every user can see important releases from the help menu.')).toBeInTheDocument();
    expect(screen.getAllByText('Communication')).toHaveLength(2);
    expect(screen.getAllByText('All users')).toHaveLength(2);
    expect(screen.getByRole('link', { name: /open help/i })).toHaveAttribute('href', '/ajuda');
  });

  it('renders empty state when no entries', () => {
    render(
      <WhatsNewModal open onClose={() => {}} entries={[]} onMarkSeen={() => {}} />,
    );
    expect(screen.getByText(/No updates yet/i)).toBeInTheDocument();
  });

  it('calls onMarkSeen on mount', () => {
    const onMarkSeen = vi.fn();
    render(
      <WhatsNewModal open onClose={() => {}} entries={ENTRIES} onMarkSeen={onMarkSeen} />,
    );
    expect(onMarkSeen).toHaveBeenCalledOnce();
  });

  it('calls onClose when ESC is pressed', () => {
    const onClose = vi.fn();
    render(
      <WhatsNewModal open onClose={onClose} entries={ENTRIES} onMarkSeen={() => {}} />,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
