import { describe, expect, it } from 'vitest';
import { getShortcutsForPortal } from './shortcuts';

describe('getShortcutsForPortal', () => {
  it('returns empty array for patient (V1)', () => {
    const groups = getShortcutsForPortal('patient');
    expect(groups).toEqual([]);
  });

  it('returns navigation + actions groups for doctor', () => {
    const groups = getShortcutsForPortal('doctor');
    expect(groups).toHaveLength(2);
    expect(groups[0].label).toBe('Navegação');
    expect(groups[1].label).toBe('Ações');
  });

  it('navigation group contains entries from NAV_ITEMS with shortcuts', () => {
    const [nav] = getShortcutsForPortal('doctor');
    const dashboard = nav.entries.find(e => e.label === 'Dashboard');
    expect(dashboard).toBeDefined();
    expect(dashboard?.keys).toEqual(['g', 'd']);
  });

  it('actions group contains command palette + cheatsheet shortcuts', () => {
    const [, actions] = getShortcutsForPortal('doctor');
    const labels = actions.entries.map(e => e.label);
    expect(labels).toContain('Buscar e executar');
    expect(labels).toContain('Abrir esta lista de atalhos');
    expect(labels).toContain('Fechar modais');
  });
});
