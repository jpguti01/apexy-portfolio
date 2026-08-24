import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PwaInstallInstructionsModal } from './pwa-install-instructions-modal';

describe('PwaInstallInstructionsModal', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <PwaInstallInstructionsModal open={false} onClose={() => {}} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders 3 numbered steps when open', () => {
    render(<PwaInstallInstructionsModal open onClose={() => {}} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Compartilhar/i)).toBeInTheDocument();
    expect(screen.getByText(/Adicionar à Tela de Início/i)).toBeInTheDocument();
    const list = screen.getByRole('list');
    expect(list.children).toHaveLength(3);
  });

  it('calls onClose when ESC is pressed', () => {
    const onClose = vi.fn();
    render(<PwaInstallInstructionsModal open onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when backdrop is clicked', () => {
    const onClose = vi.fn();
    render(<PwaInstallInstructionsModal open onClose={onClose} />);
    fireEvent.click(screen.getByTestId('pwa-modal-backdrop'));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
