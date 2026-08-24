interface Bucket {
  max: number;
  options: readonly string[];
}

const BUCKETS: readonly Bucket[] = [
  { max:    500, options: ["1 motocicleta",        "1 bezerro"] },
  { max:   1500, options: ["1 cavalo adulto",      "1 piano de cauda"] },
  { max:   3000, options: ["1 vaca leiteira",      "1 búfalo"] },
  { max:   7000, options: ["1 elefante africano",  "1 hipopótamo"] },
  { max:  15000, options: ["1 Fusca",              "1 caminhonete"] },
  { max:  30000, options: ["1 ônibus urbano vazio", "1 contêiner de carga"] },
  { max: Infinity, options: ["1 caminhão betoneira", "1 caça militar"] },
] as const;

const MIN_KG = 50;

function djb2(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return hash >>> 0;
}

export function translateTonnage(
  kg: number,
  patientId: string,
  dateIso: string,
): string | null {
  if (kg < MIN_KG) return null;
  const bucket = BUCKETS.find((b) => kg <= b.max);
  if (!bucket) return null;
  const seed = djb2(`${patientId}|${dateIso}`);
  return bucket.options[seed % bucket.options.length] ?? null;
}
