export const CONSENT_DOCUMENTS = {
  terms_of_use: '2026-06-29',
  privacy_policy: '2026-06-29',
  whatsapp_marketing: '2026-06-29',
  health_data: '2026-06-29',
  sensitive_data: '2026-06-29',
} as const;

export type ConsentDocumentType = keyof typeof CONSENT_DOCUMENTS;

export function isConsentDocumentType(value: string): value is ConsentDocumentType {
  return value in CONSENT_DOCUMENTS;
}
