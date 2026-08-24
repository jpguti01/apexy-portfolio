import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Sparkles } from 'lucide-react';
import { HelpMenuItem } from './help-menu-item';

describe('HelpMenuItem', () => {
  it('renders as <button> by default', () => {
    render(<HelpMenuItem icon={Sparkles} label="Click me" />);
    const item = screen.getByRole('menuitem', { name: 'Click me' });
    expect(item.tagName).toBe('BUTTON');
  });

  it('renders as <a target=_blank> when href is set', () => {
    render(<HelpMenuItem icon={Sparkles} label="External" href="https://example.com" />);
    const item = screen.getByRole('menuitem', { name: 'External' });
    expect(item.tagName).toBe('A');
    expect(item).toHaveAttribute('target', '_blank');
    expect(item).toHaveAttribute('rel', 'noopener noreferrer');
    expect(item).toHaveAttribute('href', 'https://example.com');
  });

  it('falls back to <button> when href is set but item is disabled', () => {
    render(<HelpMenuItem icon={Sparkles} label="Disabled link" href="https://example.com" disabled />);
    const item = screen.getByRole('menuitem', { name: 'Disabled link' });
    expect(item.tagName).toBe('BUTTON');
  });

  it('fires onClick when clicked (button)', () => {
    const onClick = vi.fn();
    render(<HelpMenuItem icon={Sparkles} label="Action" onClick={onClick} />);
    fireEvent.click(screen.getByRole('menuitem'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does NOT fire onClick when disabled', () => {
    const onClick = vi.fn();
    render(<HelpMenuItem icon={Sparkles} label="Action" onClick={onClick} disabled />);
    fireEvent.click(screen.getByRole('menuitem'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('sets aria-disabled and tabIndex=-1 when disabled', () => {
    render(<HelpMenuItem icon={Sparkles} label="Disabled" disabled />);
    const item = screen.getByRole('menuitem', { name: 'Disabled' });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveAttribute('tabIndex', '-1');
  });

  it('renders showNewBadge bullet when prop is true', () => {
    render(<HelpMenuItem icon={Sparkles} label="With badge" showNewBadge />);
    expect(screen.getByLabelText('novo')).toBeInTheDocument();
  });

  it('does NOT render badge when prop is false/undefined', () => {
    render(<HelpMenuItem icon={Sparkles} label="No badge" />);
    expect(screen.queryByLabelText('novo')).not.toBeInTheDocument();
  });

  it('renders trailing slot text', () => {
    render(<HelpMenuItem icon={Sparkles} label="With trailing" trailing="?" />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });

  it('uses ariaLabel override when provided', () => {
    render(<HelpMenuItem icon={Sparkles} label="Visible label" ariaLabel="Screen reader label" />);
    expect(screen.getByRole('menuitem', { name: 'Screen reader label' })).toBeInTheDocument();
  });
});
