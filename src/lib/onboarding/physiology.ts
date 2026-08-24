export type BiologicalSex = 'M' | 'F';

export interface PhysiologyInput {
  sex: BiologicalSex | null;
  birthDate: string;
  heightCm: number;
  weightKg: number;
  today?: Date;
}

export interface PhysiologySnapshot {
  age: number | null;
  bmrKcal: number | null;
  bmi: number | null;
  bmiLabel: string;
  bmiPosition: number;
}

export function ageFromBirthDate(birthDate: string, today = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const birth = new Date(year, month - 1, day);
  if (
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day ||
    birth > today
  ) {
    return null;
  }

  let age = today.getFullYear() - year;
  const birthdayPassed =
    today.getMonth() > month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() >= day);
  if (!birthdayPassed) age -= 1;
  return age;
}

export function defaultBirthDate(age = 30, today = new Date()): string {
  const date = new Date(today.getFullYear() - age, today.getMonth(), today.getDate());
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function calculatePhysiology(input: PhysiologyInput): PhysiologySnapshot {
  const age = ageFromBirthDate(input.birthDate, input.today);
  const validMeasurements =
    input.heightCm >= 120 &&
    input.heightCm <= 230 &&
    input.weightKg >= 30 &&
    input.weightKg <= 250;

  if (!validMeasurements) {
    return { age, bmrKcal: null, bmi: null, bmiLabel: 'Dados incompletos', bmiPosition: 0 };
  }

  const heightM = input.heightCm / 100;
  const bmi = Math.round((input.weightKg / (heightM * heightM)) * 10) / 10;
  const bmiPosition = Math.max(0, Math.min(100, ((bmi - 15) / 25) * 100));

  let bmiLabel = 'Acima da faixa de referência';
  if (bmi < 18.5) bmiLabel = 'Abaixo da faixa de referência';
  else if (bmi < 25) bmiLabel = 'Faixa de referência';
  else if (bmi < 30) bmiLabel = 'Sobrepeso';

  const bmrKcal = input.sex && age !== null && age >= 13
    ? Math.round(
        10 * input.weightKg +
        6.25 * input.heightCm -
        5 * age +
        (input.sex === 'M' ? 5 : -161)
      )
    : null;

  return { age, bmrKcal, bmi, bmiLabel, bmiPosition };
}
