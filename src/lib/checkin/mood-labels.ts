export type MoodValue = 1 | 2 | 3 | 4 | 5;

export const MOOD_LABELS: Record<MoodValue, string> = {
  1: "Desmotivado",
  2: "Sem ânimo",
  3: "Neutro",
  4: "Motivado",
  5: "Focado",
};

/**
 * Cores por nivel de mood. Nivel 5 usa tratamento especial (gradient primary)
 * no frontend — consumidores devem checar `MOOD_COLORS[5] === "gradient"`.
 */
export const MOOD_COLORS: Record<MoodValue, string> = {
  1: "#F5874A",
  2: "#F5A855",
  3: "#A9A49A",
  4: "#D4F56A",
  5: "gradient",
};

export function moodLabel(value: number | null | undefined): string {
  if (value == null) return "—";
  if (value < 1 || value > 5) return "—";
  return MOOD_LABELS[value as MoodValue];
}

export function moodColor(value: number | null | undefined): string {
  if (value == null || value < 1 || value > 5) return "#A9A49A";
  return MOOD_COLORS[value as MoodValue];
}
