import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LocaleModal } from './locale-modal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => {
    const dict: Record<string, string> = {
      title: 'Idioma',
      close: 'Fechar',
      units_label: 'Unidades',
      current: 'Atual',
      applying: 'Alterando para {language}',
      metric: 'Métrico (kg, cm)',
      imperial: 'Imperial (lb, ft)',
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

const originalFetch = global.fetch;

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ ok: true, locale: 'en' }),
  }) as unknown as typeof fetch;
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe('LocaleModal', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <LocaleModal open={false} onClose={() => {}} currentLocale="pt-BR" currentSystem="metric" />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders all six languages when open', () => {
    render(<LocaleModal open onClose={() => {}} currentLocale="pt-BR" currentSystem="metric" />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Português/)).toBeInTheDocument();
    expect(screen.getByText(/English/)).toBeInTheDocument();
    expect(screen.getByText(/Español/)).toBeInTheDocument();
    expect(screen.getByText(/Français/)).toBeInTheDocument();
    expect(screen.getByText(/Deutsch/)).toBeInTheDocument();
    expect(screen.getByText(/简体中文/)).toBeInTheDocument();
  });

  it('marks current locale with aria-checked=true', () => {
    render(<LocaleModal open onClose={() => {}} currentLocale="pt-BR" currentSystem="metric" />);
    const ptOption = screen.getByRole('radio', { name: /Português/ });
    const enOption = screen.getByRole('radio', { name: /English/ });
    expect(ptOption).toHaveAttribute('aria-checked', 'true');
    expect(enOption).toHaveAttribute('aria-checked', 'false');
  });

  it('calls fetch POST /api/locale with locale on language click', async () => {
    render(<LocaleModal open onClose={() => {}} currentLocale="pt-BR" currentSystem="metric" />);
    fireEvent.click(screen.getByRole('radio', { name: /English/ }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/locale',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ locale: 'en' }),
        }),
      ),
    );
  });

  it('renders the units group and marks the current system', () => {
    render(<LocaleModal open onClose={() => {}} currentLocale="pt-BR" currentSystem="metric" />);
    const metric = screen.getByRole('radio', { name: /Métrico/ });
    const imperial = screen.getByRole('radio', { name: /Imperial/ });
    expect(metric).toHaveAttribute('aria-checked', 'true');
    expect(imperial).toHaveAttribute('aria-checked', 'false');
  });

  it('calls fetch POST /api/locale with measurement_system on units click', async () => {
    render(<LocaleModal open onClose={() => {}} currentLocale="pt-BR" currentSystem="metric" />);
    fireEvent.click(screen.getByRole('radio', { name: /Imperial/ }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/locale',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ measurement_system: 'imperial' }),
        }),
      ),
    );
  });

  it('calls onClose when ESC is pressed', () => {
    const onClose = vi.fn();
    render(<LocaleModal open onClose={onClose} currentLocale="pt-BR" currentSystem="metric" />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
