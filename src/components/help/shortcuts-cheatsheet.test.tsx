import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ShortcutsCheatsheet } from './shortcuts-cheatsheet';

describe('ShortcutsCheatsheet', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <ShortcutsCheatsheet open={false} onClose={() => {}} portal="doctor" />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders shortcuts grouped by section when open (doctor)', () => {
    render(<ShortcutsCheatsheet open onClose={() => {}} portal="doctor" />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Navegação')).toBeInTheDocument();
    expect(screen.getByText('Ações')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Buscar e executar')).toBeInTheDocument();
  });

  it('does not render shortcut groups when portal is patient (V1)', () => {
    render(<ShortcutsCheatsheet open onClose={() => {}} portal="patient" />);
    expect(screen.queryByText('Navegação')).not.toBeInTheDocument();
    expect(screen.getByText(/Nenhum atalho disponível/i)).toBeInTheDocument();
  });

  it('calls onClose when ESC is pressed', () => {
    const onClose = vi.fn();
    render(<ShortcutsCheatsheet open onClose={onClose} portal="doctor" />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
