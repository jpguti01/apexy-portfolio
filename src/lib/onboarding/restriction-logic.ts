import {
  RESTRICTIONS,
  type Restriction,
  type RestrictionCategory,
} from './restrictions-catalog';

export interface ClinicalAdaptations {
  glutenFreeRequired: boolean;
  lowImpactTraining: boolean;
  avoidJumping: boolean;
  limitSodium: boolean;
  limitStimulants: boolean;
}

const REQUIRED_BY_CONDITION: Record<string, string[]> = {
  doenca_celiaca: ['sem_gluten'],
};

const LOW_IMPACT_CONDITIONS = new Set(['lesao_joelho', 'hernia_disco']);

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

export function requiredRestrictionValues(selected: ReadonlySet<string>): Set<string> {
  const required = new Set<string>();
  for (const [condition, values] of Object.entries(REQUIRED_BY_CONDITION)) {
    if (selected.has(condition)) values.forEach((value) => required.add(value));
  }
  return required;
}

export function withRequiredRestrictions(selected: ReadonlySet<string>): Set<string> {
  const normalized = new Set(selected);
  requiredRestrictionValues(normalized).forEach((value) => normalized.add(value));
  return normalized;
}

export function toggleRestriction(
  current: ReadonlySet<string>,
  value: string,
): Set<string> {
  const next = new Set(current);
  const required = requiredRestrictionValues(next);
  if (required.has(value)) return next;
  if (value === 'nenhuma') return new Set(['nenhuma']);

  next.delete('nenhuma');
  if (next.has(value)) next.delete(value);
  else next.add(value);

  requiredRestrictionValues(next).forEach((requiredValue) => next.add(requiredValue));
  if (next.size === 0) next.add('nenhuma');
  return next;
}

export function deriveClinicalAdaptations(
  selected: readonly string[],
): ClinicalAdaptations {
  const values = new Set(selected);
  const lowImpactTraining = selected.some((value) => LOW_IMPACT_CONDITIONS.has(value));
  const hypertension = values.has('hipertensao');
  return {
    glutenFreeRequired: values.has('doenca_celiaca'),
    lowImpactTraining,
    avoidJumping: lowImpactTraining,
    limitSodium: hypertension,
    limitStimulants: hypertension,
  };
}

export function clinicalAccuracy(
  selected: ReadonlySet<string>,
  hasValidPhone = false,
): number {
  const active = Array.from(selected).filter((value) => value !== 'nenhuma');
  if (active.length === 0) return hasValidPhone ? 20 : 0;
  const base = active.length === 1 ? 30 : active.length === 2 ? 60 : 90;
  return Math.min(100, base + (hasValidPhone ? 10 : 0));
}

export function searchRestrictions(query: string, limit = 8): Restriction[] {
  const term = normalize(query.trim());
  if (!term) return [];

  return RESTRICTIONS
    .filter((restriction) => restriction.value !== 'nenhuma')
    .map((restriction) => {
      const label = normalize(restriction.label);
      const aliases = (restriction.searchTerms ?? []).map(normalize);
      const exactPrefix = label.startsWith(term) || aliases.some((alias) => alias.startsWith(term));
      const contains = label.includes(term) || aliases.some((alias) => alias.includes(term));
      return { restriction, score: exactPrefix ? 0 : contains ? 1 : 2 };
    })
    .filter(({ score }) => score < 2)
    .sort((a, b) => a.score - b.score || a.restriction.label.localeCompare(b.restriction.label, 'pt-BR'))
    .slice(0, limit)
    .map(({ restriction }) => restriction);
}

export function categoryForRestriction(restriction: Restriction): RestrictionCategory {
  if (restriction.category) return restriction.category;
  if (restriction.group === 'estilo') return 'alimentacao';
  if (restriction.group === 'alergia') return 'alergias';
  if (restriction.group === 'saude_mental') return 'mental_neurologica';
  if (restriction.group === 'preferencia') return 'preferencias';
  return 'outras';
}
