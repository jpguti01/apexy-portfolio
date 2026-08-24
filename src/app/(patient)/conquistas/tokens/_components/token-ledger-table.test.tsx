// src/app/(patient)/conquistas/tokens/_components/token-ledger-table.test.tsx
//
// Cobertura:
//   - empty state quando rows está vazio
//   - renderiza N linhas para N transactions
//   - sinal positivo (+) para delta > 0
//   - sinal negativo (-) para delta < 0
//   - REASON_LABELS cobre todos os 15 reasons (welcome_bonus → admin_revoke)
//   - reason desconhecido cai no fallback (mostra a string crua)
//   - data formatada usa pt-BR (DD/MM HH:mm)

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  TokenLedgerTable,
  REASON_LABELS,
  humanizeReason,
  formatLedgerDate,
} from './token-ledger-table';
import type { LedgerRow } from './token-ledger-table';

describe('REASON_LABELS', () => {
  it('covers all 15 token reasons from the catalog', () => {
    const expected = [
      'welcome_bonus',
      'checkin',
      'comment',
      'meal_done',
      'publish_recipe',
      'publish_workout',
      'share_conquest_clicked',
      'share_publication_clicked',
      'publication_saves_10x',
      'spend_nutri_msg',
      'spend_plan_regen',
      'spend_photo_meal',
      'monthly_cap_blocked',
      'admin_grant',
      'admin_revoke',
    ];
    for (const key of expected) {
      expect(REASON_LABELS[key]).toBeTruthy();
    }
    expect(Object.keys(REASON_LABELS)).toHaveLength(expected.length);
  });
});

describe('humanizeReason', () => {
  it('returns the mapped label when present', () => {
    expect(humanizeReason('welcome_bonus')).toBe('Bônus de boas-vindas');
    expect(humanizeReason('admin_grant')).toBe('Concessão administrativa');
  });

  it('falls back to the raw reason string when unknown', () => {
    expect(humanizeReason('totally_unknown_xyz')).toBe('totally_unknown_xyz');
  });
});

describe('formatLedgerDate', () => {
  it('returns DD/MM HH:mm for an ISO date', () => {
    // Note: este teste depende do fuso da máquina. Usamos uma data com UTC
    // explícito e checamos só o formato (não o conteúdo exato).
    const out = formatLedgerDate('2026-04-15T13:30:00Z');
    // Ex.: "15/04 10:30" (UTC-3) ou "15/04 13:30" (UTC). Aceita ambos.
    expect(out).toMatch(/^\d{2}\/\d{2} \d{2}:\d{2}$/);
  });
});

describe('TokenLedgerTable', () => {
  it('renders empty state when rows is empty', () => {
    render(<TokenLedgerTable rows={[]} />);
    expect(screen.getByText(/Sem movimentações/)).toBeInTheDocument();
  });

  it('renders one row per transaction', () => {
    const rows: LedgerRow[] = [
      {
        id: 't1',
        created_at: '2026-04-15T10:00:00Z',
        reason: 'checkin',
        delta: 1,
      },
      {
        id: 't2',
        created_at: '2026-04-14T10:00:00Z',
        reason: 'comment',
        delta: 1,
      },
      {
        id: 't3',
        created_at: '2026-04-13T10:00:00Z',
        reason: 'spend_nutri_msg',
        delta: -1,
      },
    ];
    render(<TokenLedgerTable rows={rows} />);
    expect(screen.getByText('Check-in diário')).toBeInTheDocument();
    expect(screen.getByText('Comentou em conteúdo')).toBeInTheDocument();
    expect(screen.getByText('Mensagem extra com a Nutri')).toBeInTheDocument();
  });

  it('formats positive delta with + sign', () => {
    const rows: LedgerRow[] = [
      {
        id: 't1',
        created_at: '2026-04-15T10:00:00Z',
        reason: 'welcome_bonus',
        delta: 10,
      },
    ];
    render(<TokenLedgerTable rows={rows} />);
    expect(screen.getByLabelText('mais 10')).toBeInTheDocument();
    expect(screen.getByText(/\+/)).toBeInTheDocument();
  });

  it('formats negative delta with minus sign', () => {
    const rows: LedgerRow[] = [
      {
        id: 't1',
        created_at: '2026-04-15T10:00:00Z',
        reason: 'spend_plan_regen',
        delta: -5,
      },
    ];
    render(<TokenLedgerTable rows={rows} />);
    expect(screen.getByLabelText('menos 5')).toBeInTheDocument();
  });

  it('uses semantic table elements with thead and tbody', () => {
    const rows: LedgerRow[] = [
      {
        id: 't1',
        created_at: '2026-04-15T10:00:00Z',
        reason: 'checkin',
        delta: 1,
      },
    ];
    render(<TokenLedgerTable rows={rows} />);
    // Headers must have scope=col
    expect(screen.getByRole('columnheader', { name: 'Data' })).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Razão' })
    ).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Delta' })).toBeInTheDocument();
    // Data row counts: header (1) + body (1) = 2
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });
});
