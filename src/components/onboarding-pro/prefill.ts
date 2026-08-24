/**
 * Helpers to convert what's already in the database (from signup) into
 * the ProForm shape used by the onboarding orchestrator.
 */

import type { Council } from './types'

/**
 * doctors.crn is a single TEXT field (legacy schema). We store registration
 * as "<region> <number>" (e.g. "SP-3 12345"). This parser splits it back
 * into the two form fields. If the format is unexpected, the whole string
 * goes into `number` and `region` stays empty.
 */
export function parseCrn(crn: string | null): { region: string; number: string } {
  if (!crn) return { region: '', number: '' }
  const trimmed = crn.trim()
  if (!trimmed) return { region: '', number: '' }
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return { region: '', number: parts[0] }
  // First token is region (SP-3, RJ-1 etc), rest joined back as number.
  return { region: parts[0], number: parts.slice(1).join(' ') }
}

/**
 * Map specialty (set at signup) to the council toggle in step 2.
 * Falls back to CRN if specialty is unknown.
 */
export function councilFromSpecialty(specialty: string | null): Council {
  switch (specialty) {
    case 'nutricionista':
      return 'CRN'
    case 'personal_trainer':
      return 'CREF'
    case 'medico':
      return 'CRM'
    case 'fisioterapeuta':
    case 'psicologo':
      return 'OUTRO'
    default:
      return 'CRN'
  }
}
