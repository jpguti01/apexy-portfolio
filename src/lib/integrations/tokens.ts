import { randomBytes, createHash } from 'crypto';

/**
 * Apex Personal Access Token format:
 *   apx_<prefix>_<secret>
 *   - prefix: 12 chars hex (6 bytes = 48 bits, ~3e14 valores — sem colisao
 *     pratica em escala humana)
 *   - secret: 32 chars hex (16 bytes random = 128 bits de entropia)
 *
 * Armazenamos sha256(token completo) — token raw nunca persiste.
 */
export function generateApiToken(): { raw: string; prefix: string; hash: string } {
  const prefix = randomBytes(6).toString('hex');
  const secret = randomBytes(16).toString('hex');
  const raw = `apx_${prefix}_${secret}`;
  const hash = createHash('sha256').update(raw).digest('hex');
  return { raw, prefix, hash };
}

export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

export const TOKEN_SCOPES = [
  { value: 'read', label: 'Leitura', description: 'Ler pacientes, agendamentos, pagamentos' },
  { value: 'write', label: 'Escrita', description: 'Criar e editar dados (cuidado)' },
] as const;

export type TokenScope = (typeof TOKEN_SCOPES)[number]['value'];
