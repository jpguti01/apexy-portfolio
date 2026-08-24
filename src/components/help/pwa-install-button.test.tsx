import { describe, expect, it, vi, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PwaInstallButton } from './pwa-install-button';
import * as useInstall from '@/hooks/use-pwa-install';

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => {
    const messages: Record<string, string> = {
      'help.items.install_app': 'Instalar app',
      'help.items.app_installed': 'App instalado',
    };
    return (key: string) => messages[namespace ? `${namespace}.${key}` : key] ?? key;
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PwaInstallButton', () => {
  it('renders nothing when status is unsupported', () => {
    vi.spyOn(useInstall, 'usePwaInstall').mockReturnValue({ status: 'unsupported' });
    const { container } = render(<PwaInstallButton />);
    expect(container.firstChild).toBeNull();
  });

  it('renders disabled "App instalado" when status is installed', () => {
    vi.spyOn(useInstall, 'usePwaInstall').mockReturnValue({ status: 'installed' });
    render(<PwaInstallButton />);
    const item = screen.getByRole('menuitem', { name: /app instalado/i });
    expect(item).toHaveAttribute('aria-disabled', 'true');
  });

  it('opens instructions modal when clicked in ios-instructions state', () => {
    vi.spyOn(useInstall, 'usePwaInstall').mockReturnValue({ status: 'ios-instructions' });
    render(<PwaInstallButton />);
    fireEvent.click(screen.getByRole('menuitem', { name: /instalar app/i }));
    expect(screen.getByRole('dialog', { name: /instalar apexy no iphone/i })).toBeInTheDocument();
  });

  it('calls install() when clicked in available state', async () => {
    const install = vi.fn().mockResolvedValue('accepted');
    vi.spyOn(useInstall, 'usePwaInstall').mockReturnValue({ status: 'available', install });
    render(<PwaInstallButton />);
    fireEvent.click(screen.getByRole('menuitem', { name: /instalar app/i }));
    await waitFor(() => expect(install).toHaveBeenCalledOnce());
  });
});
