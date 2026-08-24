import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ContentCard } from './ContentCard';
import type { ContentCardData } from '@/lib/catalog/types';

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => {

    return <img {...props} />;
  },
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...rest
  }: React.PropsWithChildren<{ href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const recipe: ContentCardData = {
  id: 'r1',
  slug: 'atum-bowl',
  kind: 'recipe',
  title: 'Atum bowl',
  cover_url: null,
  creator: { handle: 'joao', rank: 'construtor' },
  recipe: { kcal: 520, protein_g: 40, prep_min: 20, meal_type: 'jantar' },
  counts: { saves: 12, adds: 5 },
};

const workout: ContentCardData = {
  id: 'w1',
  slug: 'peito-hipertrofia',
  kind: 'workout',
  title: 'Peito hipertrofia',
  cover_url: null,
  creator: { handle: 'ana', rank: 'autoridade' },
  workout: { duration_min: 45, difficulty: 'intermediario', muscle_groups: ['peito'] },
  counts: { saves: 3, adds: 1 },
};

describe('ContentCard', () => {
  it('renders recipe title and macros', () => {
    render(<ContentCard data={recipe} />);
    expect(screen.getByText('Atum bowl')).toBeInTheDocument();
    expect(screen.getByText(/520 kcal/)).toBeInTheDocument();
    expect(screen.getByText(/40g P/)).toBeInTheDocument();
  });

  it('renders workout title + duration + difficulty', () => {
    render(<ContentCard data={workout} />);
    expect(screen.getByText('Peito hipertrofia')).toBeInTheDocument();
    expect(screen.getByText(/45 min/)).toBeInTheDocument();
    expect(screen.getByText(/Intermediário/)).toBeInTheDocument();
  });

  it('links to /catalogo/c/[slug]', () => {
    render(<ContentCard data={recipe} />);
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/catalogo/c/atum-bowl');
  });

  it('shows creator handle with @', () => {
    render(<ContentCard data={recipe} />);
    expect(screen.getByText('@joao')).toBeInTheDocument();
  });

  it('shows saves pill only when saves >= 3', () => {
    const { rerender } = render(<ContentCard data={{ ...recipe, counts: { saves: 2, adds: 0 } }} />);
    expect(screen.queryByText('2')).not.toBeInTheDocument();
    rerender(<ContentCard data={{ ...recipe, counts: { saves: 12, adds: 0 } }} />);
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});
