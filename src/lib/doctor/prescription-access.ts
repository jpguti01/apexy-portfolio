import { type SpecialistAppKind, normalizeSpecialty } from "./specialist-apps";

export type PrescriptionTab = "nutrition" | "workout";

export const PRESCRIPTION_ACCESS: Record<SpecialistAppKind, readonly PrescriptionTab[]> = {
  general:           ["nutrition", "workout"],
  nutricionista:     ["nutrition"],
  personal_trainer:  ["workout"],
  medico:            ["nutrition", "workout"],
  fisioterapeuta:    ["workout"],
  psicologo:         [],
};

export function getAllowedPrescriptionTabs(specialty: string | null | undefined): PrescriptionTab[] {
  return [...PRESCRIPTION_ACCESS[normalizeSpecialty(specialty)]];
}

export function isPrescriptionAllowed(specialty: string | null | undefined, tab: PrescriptionTab): boolean {
  return getAllowedPrescriptionTabs(specialty).includes(tab);
}
