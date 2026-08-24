import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { HelpMenu } from './help-menu';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'pt-BR',
  useTranslations: () => {
    const dict: Record<string, string> = {
      'aria.menu': 'Menu de ajuda',
      'aria.unseen_updates': 'novidades não vistas',
      'aria.unseen_updates_count': '{count} novidades não vistas',
      'sections.updates': 'Atualizações',
      'sections.essentials': 'Essenciais',
      'sections.support': 'Suporte',
      'items.help': 'Ajuda',
      'items.whats_new': 'Novidades',
      'items.install_app': 'Instalar app',
      'items.app_installed': 'App instalado',
      'items.shortcuts': 'Atalhos',
      'items.restart_tour': 'Refazer tour',
      'items.language': 'Idioma',
      'items.whatsapp': 'Falar no WhatsApp',
      'items.help_center': 'Central de ajuda',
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

describe('HelpMenu', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the trigger button with aria-label', () => {
    render(<HelpMenu portal="doctor" />);
    const button = screen.getByRole('button', { name: /ajuda/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens popover on click', () => {
    render(<HelpMenu portal="doctor" />);
    const button = screen.getByRole('button', { name: /ajuda/i });
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Atualizações')).toBeInTheDocument();
    expect(screen.getByText('Essenciais')).toBeInTheDocument();
    expect(screen.getByText('Suporte')).toBeInTheDocument();
  });

  it('shows a numeric updates badge when releases are unseen', () => {
    render(<HelpMenu portal="doctor" />);
    expect(screen.getByLabelText(/novidades não vistas/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /ajuda/i }));
    expect(screen.getAllByText(/^[1-9][0-9]*$|9\+$/).length).toBeGreaterThan(0);
  });

  it('closes popover after pointer leaves the menu area', () => {
    vi.useFakeTimers();
    render(<HelpMenu portal="doctor" />);
    const button = screen.getByRole('button', { name: /ajuda/i });
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    fireEvent.mouseLeave(button.closest('div')!);
    act(() => {
      vi.advanceTimersByTime(130);
    });
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows "Atalhos" item for doctor portal', () => {
    render(<HelpMenu portal="doctor" />);
    fireEvent.click(screen.getByRole('button', { name: /ajuda/i }));
    expect(screen.getByText('Atalhos')).toBeInTheDocument();
  });

  it('opens the language dialog from the help popover', () => {
    render(<HelpMenu portal="doctor" />);
    fireEvent.click(screen.getByRole('button', { name: /ajuda/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /idioma/i }));
    expect(screen.getByRole('dialog', { name: /idioma/i })).toBeInTheDocument();
  });

  it('keeps the language dialog open if the pointer leaves the help area', () => {
    vi.useFakeTimers();
    render(<HelpMenu portal="doctor" />);
    fireEvent.click(screen.getByRole('button', { name: /ajuda/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /idioma/i }));
    fireEvent.mouseLeave(screen.getByRole('button', { name: /ajuda/i }).closest('div')!);
    act(() => {
      vi.advanceTimersByTime(130);
    });
    expect(screen.getByRole('dialog', { name: /idioma/i })).toBeInTheDocument();
  });

  it('hides "Atalhos" item for patient portal (V1)', () => {
    render(<HelpMenu portal="patient" />);
    fireEvent.click(screen.getByRole('button', { name: /ajuda/i }));
    expect(screen.queryByText('Atalhos')).not.toBeInTheDocument();
  });

  it('central de ajuda links to /ajuda (in-app)', () => {
    render(<HelpMenu portal="doctor" />);
    fireEvent.click(screen.getByRole('button', { name: /ajuda/i }));
    const helpCenterItem = screen.getByRole('menuitem', { name: /central de ajuda/i });
    expect(helpCenterItem).toHaveAttribute('href', '/ajuda');
    expect(helpCenterItem).not.toHaveAttribute('target', '_blank');
  });

  it('hotkey "?" opens cheatsheet for doctor', () => {
    render(<HelpMenu portal="doctor" />);
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog', { name: /atalhos de teclado/i })).toBeInTheDocument();
  });

  it('hotkey "?" does NOT trigger when target is an input', () => {
    render(
      <>
        <input type="text" data-testid="my-input" />
        <HelpMenu portal="doctor" />
      </>,
    );
    const input = screen.getByTestId('my-input');
    input.focus();
    fireEvent.keyDown(input, { key: '?' });
    expect(screen.queryByRole('dialog', { name: /atalhos de teclado/i })).not.toBeInTheDocument();
  });

  it('hotkey "?" does NOT fire on patient portal', () => {
    render(<HelpMenu portal="patient" />);
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.queryByRole('dialog', { name: /atalhos de teclado/i })).not.toBeInTheDocument();
  });
});
