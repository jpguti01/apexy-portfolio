const LB_PER_KG = 2.2046226218;
const CM_PER_IN = 2.54;
const ML_PER_FLOZ = 29.5735295625;

export const kgToLb = (kg: number): number => kg * LB_PER_KG;
export const lbToKg = (lb: number): number => lb / LB_PER_KG;

/** Converte cm → pés e polegadas, arredondando polegadas pro inteiro mais próximo
 *  e propagando 12in → +1ft (evita "5ft 12in"). */
export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const totalInches = cm / CM_PER_IN;
  let ft = Math.floor(totalInches / 12);
  let inch = Math.round(totalInches - ft * 12);
  if (inch === 12) {
    ft += 1;
    inch = 0;
  }
  return { ft, inch };
}

export const ftInToCm = (ft: number, inch: number): number => (ft * 12 + inch) * CM_PER_IN;

export const mlToFlOz = (ml: number): number => ml / ML_PER_FLOZ;
export const flOzToMl = (flOz: number): number => flOz * ML_PER_FLOZ;
