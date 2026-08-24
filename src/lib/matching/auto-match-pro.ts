/**
 * Auto-matching de paciente Pro a um especialista disponível.
 *
 * Algoritmo:
 * 1. Filtra elegíveis: aceitando Pro + tem vaga + specialty compatível
 * 2. Sort: menor active_pro_count primeiro (load balance)
 * 3. Desempata aleatoriamente entre especialistas com mesma carga mínima
 *
 * Pure function — sem side effects, sem fetch DB. Recebe candidates já carregados.
 * Caller é responsável por popular `active_pro_count` (count de assignments ativos).
 */

export interface DoctorCandidate {
  id: string;
  specialty: string;
  accepting_pro_patients: boolean;
  active_pro_count: number;
  max_pro_patients: number;
}

export interface PatientForMatching {
  id: string;
  nutrition_goal: string | null;
}

/**
 * V1: Pro patient sempre quer nutricionista (todo mundo come). Médico/general
 * também servem como fallback. Personal/fisio/psicologo não cobrem o caso de uso
 * de "plano alimentar montado por especialista" prometido no Pro.
 *
 * Quando spec evoluir pra Pro com personal trainer (workout-only), adicionar
 * parâmetro de modalidade.
 */
export function isCompatibleSpecialty(
  specialty: string,
  _nutritionGoal: string | null,
): boolean {
  const COMPATIBLE = new Set(["nutricionista", "medico", "general"]);
  return COMPATIBLE.has(specialty.toLowerCase());
}

export function selectProSpecialist(
  patient: PatientForMatching,
  candidates: DoctorCandidate[],
): DoctorCandidate | null {
  const eligible = candidates.filter(
    (c) =>
      c.accepting_pro_patients &&
      c.active_pro_count < c.max_pro_patients &&
      isCompatibleSpecialty(c.specialty, patient.nutrition_goal),
  );

  if (eligible.length === 0) return null;

  // Load balance — pega menor active_pro_count
  const minCount = Math.min(...eligible.map((c) => c.active_pro_count));
  const tied = eligible.filter((c) => c.active_pro_count === minCount);

  // Desempate aleatório
  const idx = Math.floor(Math.random() * tied.length);
  return tied[idx];
}
