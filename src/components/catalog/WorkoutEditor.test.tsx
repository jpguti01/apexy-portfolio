import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkoutEditor } from './WorkoutEditor';

beforeEach(() => {
  globalThis.sessionStorage?.clear();
});

describe('WorkoutEditor', () => {
  it('keeps submit disabled until title, duration, muscle group and exercise exist', () => {
    render(<WorkoutEditor onSubmit={vi.fn()} />);
    expect(screen.getByRole('button', { name: /catalog_workout_editor\.publish/i })).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText(/catalog_workout_editor\.placeholders\.title/i), {
      target: { value: 'Peito e triceps' },
    });
    fireEvent.change(screen.getByLabelText(/catalog_workout_editor\.duration/i), {
      target: { value: '45' },
    });
    fireEvent.click(screen.getByRole('button', { name: /catalog_workout_editor\.muscles\.peito/i }));
    fireEvent.change(screen.getAllByPlaceholderText(/catalog_workout_editor\.exercise\.name_placeholder/i)[0], {
      target: { value: 'Supino reto' },
    });
    expect(screen.getByRole('button', { name: /catalog_workout_editor\.publish/i })).not.toBeDisabled();
  });

  it('allows adding exercises', () => {
    render(<WorkoutEditor onSubmit={vi.fn()} />);
    fireEvent.click(screen.getByText(/catalog_workout_editor\.exercise\.add/i));
    expect(screen.getAllByPlaceholderText(/catalog_workout_editor\.exercise\.name_placeholder/i).length).toBe(2);
  });
});
