import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ScrollWheelPicker } from '@/components/onboarding/scroll-wheel-picker';

describe('ScrollWheelPicker', () => {
  it('renderiza valor central', () => {
    render(
      <ScrollWheelPicker min={18} max={90} value={25} onChange={() => {}} suffix="anos" />
    );
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByText(/25/)).toBeInTheDocument();
  });

  it('tecla seta para cima incrementa', () => {
    const onChange = vi.fn();
    render(
      <ScrollWheelPicker min={18} max={90} value={25} onChange={onChange} suffix="anos" />
    );
    const box = screen.getByRole('listbox');
    fireEvent.keyDown(box, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(26);
  });

  it('tecla seta para baixo decrementa', () => {
    const onChange = vi.fn();
    render(
      <ScrollWheelPicker min={18} max={90} value={25} onChange={onChange} suffix="anos" />
    );
    const box = screen.getByRole('listbox');
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith(24);
  });

  it('clamp em min', () => {
    const onChange = vi.fn();
    render(
      <ScrollWheelPicker min={18} max={90} value={18} onChange={onChange} suffix="anos" />
    );
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'ArrowDown' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('respeita step', () => {
    const onChange = vi.fn();
    render(
      <ScrollWheelPicker min={30} max={250} step={0.5} value={70} onChange={onChange} suffix="kg" />
    );
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(70.5);
  });
});
