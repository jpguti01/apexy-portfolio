import { RESTRICTIONS, type Restriction } from './restrictions-catalog';

const BLOCKING_VALUES: Set<string> = new Set(
  RESTRICTIONS.filter((r) => r.blocks_ai_plan === true).map((r) => r.value),
);

/**
 * True quando alguma das restricoes selecionadas pelo paciente exige
 * acompanhamento profissional contínuo e portanto bloqueia a geração
 * automática de plano IA.
 */
export function hasBlockingClinicalConditions(
  selected: readonly string[],
): boolean {
  for (const code of selected) {
    if (BLOCKING_VALUES.has(code)) return true;
  }
  return false;
}

/**
 * Retorna as Restriction completas que disparam bloqueio, na ordem do catalogo.
 * Útil pra apresentar ao paciente quais condições foram detectadas.
 */
export function getBlockingConditions(
  selected: readonly string[],
): Restriction[] {
  const selectedSet = new Set(selected);
  return RESTRICTIONS.filter(
    (r) => r.blocks_ai_plan === true && selectedSet.has(r.value),
  );
}
