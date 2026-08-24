import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PatientMediaInbox } from './patient-media-inbox';
import type { PatientMediaNotification } from '@/lib/doctor/media-notifications';

const notification: PatientMediaNotification = {
  id: 'media-meal-1',
  type: 'food_photo_uploaded',
  category: 'meal',
  mediaKind: 'photo',
  title: 'Refeição enviada para revisão',
  summary: 'Ana Carolina enviou almoço por foto.',
  detail: '542 kcal · 38g proteína · alta confiança',
  patientId: 'patient-1',
  patientName: 'Ana Carolina Pereira',
  patientAvatarUrl: null,
  mediaUrl: 'https://example.com/meal.jpg',
  mediaAlt: 'Foto do almoço da Ana',
  href: '/cockpit/patient-1?tab=nutricao',
  sourceLabel: 'Apex Vision',
  readAt: null,
  createdAt: '2026-08-10T12:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.style.overflow = '';
});

describe('PatientMediaInbox', () => {
  it('abre o envio no preview em vez de transformar Abrir em navegação', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    render(<PatientMediaInbox items={[notification]} />);

    const openButton = screen.getByRole('button', { name: /^Abrir$/i });
    expect(screen.queryByRole('link', { name: /^Abrir$/i })).not.toBeInTheDocument();

    fireEvent.click(openButton);

    const dialog = screen.getByRole('dialog', { name: /refeição enviada para revisão/i });
    expect(within(dialog).getByRole('img', { name: /foto do almoço da ana/i })).toBeInTheDocument();
    expect(within(dialog).getByText('542 kcal · 38g proteína · alta confiança')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: /ver paciente/i })).toHaveAttribute(
      'href',
      notification.href,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
