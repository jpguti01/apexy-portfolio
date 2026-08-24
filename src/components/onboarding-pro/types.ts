/**
 * Shared types for the professional onboarding state machine.
 * The orchestrator holds a single ProForm record and threads it through
 * the 5 screens.
 */

export type Council = 'CRN' | 'CREF' | 'CRM' | 'OUTRO'

export type BillingModel = 'monthly' | 'pay_per_consultation' | 'package_3m'

export type PixKeyType = '' | 'cpf' | 'cnpj' | 'email' | 'phone' | 'random'

export interface ProForm {
  // Step 2 — verification
  council: Council
  council_region: string
  council_number: string
  verified: boolean

  // Step 3 — about
  display_name: string
  tagline: string
  bio: string
  specialties: string[]

  // Step 4 — pricing & recebimento
  price_brl: number
  billing_model: BillingModel
  payout_pix_key: string
  payout_pix_key_type: PixKeyType

  // Step 5 — completion (set on finish)
  marketplace_listed: boolean
}

export const DEFAULT_PRO_FORM: ProForm = {
  council: 'CRN',
  council_region: '',
  council_number: '',
  verified: false,

  display_name: '',
  tagline: '',
  bio: '',
  specialties: [],

  price_brl: 220,
  billing_model: 'monthly',
  payout_pix_key: '',
  payout_pix_key_type: '',

  marketplace_listed: false,
}

/**
 * One row from `specialty_tags` — fetched server-side and threaded through
 * the orchestrator. Form.specialties stores these slugs (e.g.
 * "nutri-hipertrofia"), which the finish route uses to upsert doctor_tags.
 */
export interface SpecialtyOption {
  slug: string
  label: string
  emoji?: string | null
}

/**
 * Static fallback used only when the DB lookup returns nothing (e.g. doctor
 * specialty is null because the user picked "Outro" at signup). Slugs here
 * are placeholders — they won't match any specialty_tags row, so persistence
 * is silently skipped if the user advances with these selected.
 */
export const SPECIALTY_OPTIONS_FALLBACK: SpecialtyOption[] = [
  { slug: 'fallback-hipertrofia', label: 'Hipertrofia' },
  { slug: 'fallback-emagrecimento', label: 'Emagrecimento' },
  { slug: 'fallback-performance', label: 'Performance' },
]
