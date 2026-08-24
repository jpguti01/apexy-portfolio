export const BODY_FOCUS_REGIONS = [
  'peito',
  'costas',
  'abdomen',
  'biceps',
  'triceps',
  'antebraco',
  'pernas',
  'posteriores',
  'gluteos',
  'ombros',
  'panturrilha',
  'trapezio',
  'core',
] as const;

export type BodyFocusRegion = (typeof BODY_FOCUS_REGIONS)[number] | 'bracos' | 'corpo_todo';
export type FocusPriority = 'primary' | 'secondary';
export type FocusPriorities = Partial<Record<BodyFocusRegion, FocusPriority>>;
export type FocusPresetId = 'full_body' | 'push' | 'pull' | 'legs' | 'upper';

export interface FocusPreset {
  id: FocusPresetId;
  label: string;
  regions: BodyFocusRegion[];
  priorities: FocusPriorities;
}

export const FOCUS_PRESETS: FocusPreset[] = [
  {
    id: 'full_body',
    label: 'Corpo inteiro',
    regions: ['corpo_todo', ...BODY_FOCUS_REGIONS],
    priorities: Object.fromEntries(
      BODY_FOCUS_REGIONS.map((region) => [region, 'secondary']),
    ) as FocusPriorities,
  },
  {
    id: 'push',
    label: 'Push',
    regions: ['peito', 'ombros', 'triceps'],
    priorities: { peito: 'primary', ombros: 'secondary', triceps: 'secondary' },
  },
  {
    id: 'pull',
    label: 'Pull',
    regions: ['costas', 'trapezio', 'biceps'],
    priorities: { costas: 'primary', trapezio: 'secondary', biceps: 'secondary' },
  },
  {
    id: 'legs',
    label: 'Pernas',
    regions: ['pernas', 'posteriores', 'gluteos', 'panturrilha'],
    priorities: {
      pernas: 'primary',
      posteriores: 'secondary',
      gluteos: 'secondary',
      panturrilha: 'secondary',
    },
  },
  {
    id: 'upper',
    label: 'Superior',
    regions: ['peito', 'costas', 'ombros', 'biceps', 'triceps'],
    priorities: {
      peito: 'primary',
      costas: 'primary',
      ombros: 'secondary',
      biceps: 'secondary',
      triceps: 'secondary',
    },
  },
];

export function normalizeBodyFocusRegions(regions: readonly BodyFocusRegion[]): BodyFocusRegion[] {
  const normalized = regions.flatMap<BodyFocusRegion>((region) =>
    region === 'bracos' ? ['biceps', 'antebraco'] : [region],
  );
  return Array.from(new Set(normalized));
}

export function safeModeRegions(restrictions: readonly string[]): Set<BodyFocusRegion> {
  const safe = new Set<BodyFocusRegion>();
  const selected = new Set(restrictions);
  if (selected.has('lesao_joelho')) {
    safe.add('pernas');
    safe.add('posteriores');
  }
  if (selected.has('lesao_ombro')) {
    safe.add('ombros');
    safe.add('peito');
  }
  if (selected.has('hernia_disco') || selected.has('dor_lombar')) {
    safe.add('core');
    safe.add('abdomen');
    safe.add('costas');
    safe.add('posteriores');
  }
  return safe;
}

export function matchingPreset(regions: readonly BodyFocusRegion[]): FocusPresetId | null {
  const selected = new Set(normalizeBodyFocusRegions(regions));
  if (
    selected.has('corpo_todo')
    || BODY_FOCUS_REGIONS.every((region) => selected.has(region))
  ) {
    return 'full_body';
  }
  const preset = FOCUS_PRESETS.find((candidate) => {
    const expected = new Set(normalizeBodyFocusRegions(candidate.regions));
    return selected.size === expected.size && Array.from(selected).every((region) => expected.has(region));
  });
  return preset?.id ?? null;
}

export function bodyFocusInsight(
  regions: readonly BodyFocusRegion[],
  priorities: FocusPriorities,
): string {
  const preset = matchingPreset(regions);
  if (preset === 'full_body') return 'Programa equilibrado para trabalhar o corpo inteiro ao longo da semana.';
  if (preset === 'push') return 'Combinação ideal para um Push Day com peito, ombros e tríceps.';
  if (preset === 'pull') return 'Combinação ideal para um Pull Day com costas, trapézio e bíceps.';
  if (preset === 'legs') return 'Treino completo de membros inferiores com cadeia anterior e posterior.';
  if (preset === 'upper') return 'Divisão de membros superiores com equilíbrio entre empurrar e puxar.';

  const selected = normalizeBodyFocusRegions(regions).filter((region) => region !== 'corpo_todo');
  const primaryCount = selected.filter((region) => priorities[region] === 'primary').length;
  if (selected.length === 0) return 'Selecione um músculo ou aplique uma divisão rápida para começar.';
  return `${selected.length} grupos selecionados, com ${primaryCount || 1} em foco principal. A IA distribuirá o volume sem abandonar o restante do corpo.`;
}
