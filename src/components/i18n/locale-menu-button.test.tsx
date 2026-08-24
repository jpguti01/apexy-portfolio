import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LocaleMenuButton } from './locale-menu-button';
import { UnitsProvider } from '@/lib/units/units-provider';

vi.mock('next-intl', () => ({
  useLocale: () => 'pt-BR',
  useTranslations: () => {
    const dict: Record<string, string> = {
      'items.language': 'Idioma',
      'locale_modal.title': 'Idioma',
      'locale_modal.close': 'Fechar',
      'locale_modal.units_label': 'Unidades',
      'locale_modal.metric': 'Métrico (kg, cm)',
      'locale_modal.imperial': 'Imperial (lb, ft)',
      'locale_modal.applying': 'Alterando para {language}',
      title: 'Idioma',
      close: 'Fechar',
      units_label: 'Unidades',
      metric: 'Métrico (kg, cm)',
      imperial: 'Imperial (lb, ft)',
      applying: 'Alterando para {language}',
    };
    const t = ((key: string, params?: Record<string, unknown>) => {
      const value = dict[key] ?? key;
      return params
        ? value.replace(/\{(\w+)\}/g, (_m, name: string) => String(params[name] ?? ''))
        : value;
    }) as ((key: string, params?: Record<string, unknown>) => string) & { has: (key: string) => boolean };
    t.has = () => true;
    return t;
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

function renderWithUnits(ui: React.ReactElement) {
  return render(<UnitsProvider initialSystem="metric">{ui}</UnitsProvider>);
}

describe('LocaleMenuButton', () => {
  it('renders the current locale label', () => {
    renderWithUnits(<LocaleMenuButton />);
    expect(screen.getByRole('menuitem', { name: /idioma/i })).toBeInTheDocument();
    expect(screen.getByText(/Português/)).toBeInTheDocument();
  });

  it('opens modal when clicked', () => {
    renderWithUnits(<LocaleMenuButton />);
    fireEvent.click(screen.getByRole('menuitem'));
    expect(screen.getByRole('dialog', { name: /idioma/i })).toBeInTheDocument();
  });
});
