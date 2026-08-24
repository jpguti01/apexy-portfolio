export function calculateBmi(weightKg: number, heightCm: number): number | null {
  if (weightKg <= 0 || heightCm <= 0) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function bmiMessage(bmi: number): string {
  if (bmi < 18.5) return 'Voce esta um pouco abaixo do peso — vamos construir forca juntos.';
  if (bmi < 25) return 'Voce esta em uma faixa saudavel — vamos potencializar!';
  if (bmi < 30) return 'Voce esta em sobrepeso — uma transformacao te espera.';
  return 'Voce esta em obesidade — cada passo contara.';
}
