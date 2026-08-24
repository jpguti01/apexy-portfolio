import { NAV_ITEMS } from '@/lib/doctor/nav-config';

export type ShortcutEntry = {
  /** Tokens em ordem (ex: ['g', 'd'] para o chord "g d", ['⌘', 'K'] para Cmd+K). */
  keys: string[];
  label: string;
};

export type ShortcutGroup = {
  label: string;
  entries: ShortcutEntry[];
};

export function getShortcutsForPortal(portal: 'patient' | 'doctor'): ShortcutGroup[] {
  if (portal === 'patient') return []; // V1: paciente não tem chord shortcuts
  return [
    {
      label: 'Navegação',
      entries: NAV_ITEMS
        .filter(item => item.shortcut)
        .map(item => ({
          keys: item.shortcut!.split(' '),
          label: item.label,
        })),
    },
    {
      label: 'Ações',
      entries: [
        { keys: ['⌘', 'K'], label: 'Buscar e executar' },
        { keys: ['?'], label: 'Abrir esta lista de atalhos' },
        { keys: ['Esc'], label: 'Fechar modais' },
      ],
    },
  ];
}
