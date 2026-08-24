/**
 * Gera um CSS linear-gradient determinístico baseado no slug.
 * Usado como fallback quando o profissional não fez upload de capa.
 */
export function gradientFromSlug(slug: string): string {
  let hash = 2166136261;
  for (const c of slug) {
    hash ^= c.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const hue1 = Math.abs(hash) % 360;
  const hue2 = (hue1 + 60) % 360;
  return `linear-gradient(135deg, hsl(${hue1} 55% 28%), hsl(${hue2} 60% 18%))`;
}
