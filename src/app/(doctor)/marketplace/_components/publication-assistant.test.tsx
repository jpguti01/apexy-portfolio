import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PublicationAssistant, type MarketplaceTopicSuggestion } from './publication-assistant';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) => {
    const messages: Record<string, string> = {
      create: 'Create publication',
      helper: 'Apex AI prepares the draft and opens the right editor.',
      create_in_2min: 'Create in 2 min',
      badge: 'Apex AI',
      title: 'Publication assistant',
      close: 'Close assistant',
      'steps.format': 'Format',
      'steps.draft': 'Draft',
      'steps.editor': 'Editor',
      topic: 'Topic',
      angle: 'Angle',
      switch_format: 'Change format',
      generate_draft: 'Generate draft',
      draft_ready: 'Draft ready for the {format} editor.',
      draft_ready_body: 'The editor opens with topic, source, and angle for the next content step.',
      open_editor: 'Open editor',
      'formats.article.label': 'Article',
      'formats.article.description': 'Search and authority text',
      'formats.recipe.label': 'Recipe',
      'formats.recipe.description': 'Macros and preparation published in the catalog',
      'formats.video.label': 'Video',
      'formats.video.description': 'Short, lesson, or script for a vertical feed',
      'formats.case.label': 'Case',
      'formats.case.description': 'Progress story with patient consent',
      'formats.workout.label': 'Workout',
      'formats.workout.description': 'Shareable professional session',
      'drafts.article.title': 'Article draft',
      'drafts.article.angle': 'Article angle',
      'drafts.case.title': 'Case draft',
      'drafts.case.angle': 'Case angle',
      'drafts.recipe.title': 'Recipe draft',
      'drafts.recipe.angle': 'Recipe angle',
      'drafts.workout.title': 'Workout draft',
      'drafts.workout.angle': 'Workout angle',
      'drafts.video.title': 'Video draft',
      'drafts.video.angle': 'Video angle',
    };

    return (messages[key] ?? key).replaceAll('{format}', values?.format ?? '');
  },
}));

const suggestions: MarketplaceTopicSuggestion[] = [
  {
    id: 'breakfast',
    kind: 'recipe',
    source: 'Buscas em alta',
    title: 'Cafe da manha para hipertrofia',
    description: 'Opcoes praticas para pacientes.',
    angle: 'Receita com macros e substituicoes.',
  },
];

describe('PublicationAssistant', () => {
  afterEach(() => {
    document.body.style.overflow = '';
    push.mockClear();
  });

  it('opens the assistant in an opaque modal surface', () => {
    render(<PublicationAssistant suggestions={suggestions} />);

    fireEvent.click(screen.getByRole('button', { name: /create publication/i }));

    const dialog = screen.getByRole('dialog', { name: /publication assistant/i });
    const overlay = dialog.parentElement;

    expect(dialog).toBeInTheDocument();
    expect(overlay).toHaveClass('fixed', 'items-center', 'justify-center', 'overflow-hidden');
    expect(overlay).not.toHaveClass('overflow-y-auto');
    expect(dialog).toHaveClass('max-h-[calc(100dvh-2rem)]', 'overflow-hidden');
    expect(dialog).toHaveClass('bg-[var(--color-bg2)]');
    expect(dialog).not.toHaveClass('bg-[var(--material-card)]');
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('opens from a topic suggestion with the selected topic prefilled', () => {
    render(<PublicationAssistant suggestions={suggestions} />);

    fireEvent.click(screen.getByRole('button', { name: /cafe da manha para hipertrofia/i }));

    expect(screen.getByRole('dialog', { name: /publication assistant/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue('Cafe da manha para hipertrofia')).toBeInTheDocument();
  });
});
