import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RecipeEditor } from './RecipeEditor';

beforeEach(() => {
  globalThis.sessionStorage?.clear();
});

describe('RecipeEditor', () => {
  it('keeps submit disabled until required fields are filled', () => {
    render(<RecipeEditor onSubmit={vi.fn()} />);
    expect(screen.getByRole('button', { name: /catalog_recipe_editor\.publish/i })).toBeDisabled();
  });

  it('enables submit when title, kcal, meal and ingredient are present', () => {
    render(<RecipeEditor onSubmit={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/catalog_recipe_editor\.placeholders\.title/i), {
      target: { value: 'Omelete fit' },
    });
    fireEvent.change(screen.getByLabelText(/kcal/i), { target: { value: '320' } });
    fireEvent.change(screen.getByLabelText(/catalog_recipe_editor\.labels\.protein/i), {
      target: { value: '28' },
    });
    fireEvent.change(screen.getByLabelText(/catalog_recipe_editor\.labels\.carbs/i), {
      target: { value: '10' },
    });
    fireEvent.change(screen.getByLabelText(/catalog_recipe_editor\.labels\.fat/i), {
      target: { value: '18' },
    });
    fireEvent.click(screen.getByRole('button', { name: /catalog_recipe_editor\.meals\.cafe/i }));
    fireEvent.change(screen.getByPlaceholderText(/catalog_recipe_editor\.ingredient\.placeholder/i), {
      target: { value: 'ovos, 2 un' },
    });
    expect(screen.getByRole('button', { name: /catalog_recipe_editor\.publish/i })).not.toBeDisabled();
  });

  it('persists the draft in sessionStorage and restores it on mount', () => {
    const { unmount } = render(<RecipeEditor onSubmit={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/catalog_recipe_editor\.placeholders\.title/i), {
      target: { value: 'Panqueca' },
    });
    unmount();
    render(<RecipeEditor onSubmit={vi.fn()} />);
    expect(
      (screen.getByPlaceholderText(/catalog_recipe_editor\.placeholders\.title/i) as HTMLInputElement)
        .value,
    ).toBe('Panqueca');
  });
});
