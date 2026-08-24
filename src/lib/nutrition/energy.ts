export type Formula = "mifflin" | "harris" | "katch";
export type Sex = "male" | "female";

export const ACTIVITY_FACTORS = [
  { value: 1.2, label: "Sedentário (pouco ou nenhum exercício)" },
  { value: 1.375, label: "Leve (exercício 1-3x/semana)" },
  { value: 1.55, label: "Moderado (exercício 3-5x/semana)" },
  { value: 1.725, label: "Intenso (exercício 6-7x/semana)" },
  { value: 1.9, label: "Muito intenso (2x/dia, trabalho físico)" },
];

export const GOAL_ADJUSTMENTS: Record<string, number> = {
  emagrecimento_agressivo: -500,
  emagrecimento: -300,
  manutencao: 0,
  hipertrofia_leve: 200,
  hipertrofia: 400,
};

export const GOAL_LABELS: Record<string, string> = {
  emagrecimento_agressivo: "Emagrecimento agressivo",
  emagrecimento: "Emagrecimento",
  manutencao: "Manutenção",
  hipertrofia_leve: "Hipertrofia leve",
  hipertrofia: "Hipertrofia",
};

export function calcBMR(opts: {
  formula: Formula;
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  bodyFatPct?: number | null;
}): number {
  const { formula, sex, age, weightKg, heightCm, bodyFatPct } = opts;
  if (formula === "katch" && bodyFatPct != null) {
    const leanMass = weightKg * (1 - bodyFatPct / 100);
    return 370 + 21.6 * leanMass;
  }
  if (formula === "harris") {
    return sex === "male"
      ? 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * age
      : 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.33 * age;
  }
  return sex === "male"
    ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
    : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
}

export function calcMacros(opts: {
  targetKcal: number;
  weightKg: number;
  proteinGPerKg: number;
  fatPct: number;
}) {
  const { targetKcal, weightKg, proteinGPerKg, fatPct } = opts;
  const proteinG = proteinGPerKg * weightKg;
  const proteinKcal = proteinG * 4;
  const fatKcal = (fatPct / 100) * targetKcal;
  const fatG = fatKcal / 9;
  const carbsKcal = Math.max(0, targetKcal - proteinKcal - fatKcal);
  const carbsG = carbsKcal / 4;
  return { proteinG, fatG, carbsG, proteinKcal, fatKcal, carbsKcal };
}

export function calcBMI(weightKg: number, heightCm: number): number {
  if (!weightKg || !heightCm) return 0;
  const h = heightCm / 100;
  return weightKg / (h * h);
}

export function bmiClassification(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: "Abaixo do peso", color: "#9cc84a" };
  if (bmi < 25) return { label: "Peso normal", color: "#d4f56a" };
  if (bmi < 30) return { label: "Sobrepeso", color: "#F59E0B" };
  if (bmi < 35) return { label: "Obesidade grau I", color: "#F97316" };
  if (bmi < 40) return { label: "Obesidade grau II", color: "#EF4444" };
  return { label: "Obesidade grau III", color: "#B91C1C" };
}
