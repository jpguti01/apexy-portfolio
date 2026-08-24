import { slugify, uniqueSlug } from "@/lib/catalog/slugify";

/**
 * Gera slug unico para um doctor a partir do nome publico.
 * Reusa as funcoes ja testadas em catalog/slugify.
 */
export async function uniqueDoctorSlug(
  displayName: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(displayName || "nutricionista");
  return uniqueSlug(base, exists);
}
