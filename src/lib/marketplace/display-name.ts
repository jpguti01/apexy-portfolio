/**
 * Gera nome de exibição público a partir do nome completo do paciente.
 * "João Pedro Gutierrez" → "João G."
 * "Ana" → "Ana"
 * "" / "  " → "Anônimo"
 *
 * Snapshot é gravado em doctor_reviews.display_name no momento do INSERT —
 * mudanças futuras em profiles.name não afetam reviews antigas.
 */
export function formatDisplayName(fullName: string): string {
  const trimmed = fullName.trim().replace(/\s+/g, " ");
  if (!trimmed) return "Anônimo";

  const cap = (s: string) =>
    s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1).toLocaleLowerCase("pt-BR");

  const parts = trimmed.split(" ");
  if (parts.length === 1) return cap(parts[0]);

  const first = cap(parts[0]);
  const last = cap(parts[parts.length - 1]);
  return `${first} ${last.charAt(0)}.`;
}
