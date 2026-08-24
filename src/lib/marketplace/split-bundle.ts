/**
 * Calcula split de um bundle multi-especialista.
 * Pure function — sem fetch DB.
 */
export interface BundleItem {
  doctorId: string;
  priceCents: number;
}

export interface PerSpecialistSplit {
  doctorId: string;
  specialistCents: number;
  apexFeeCents: number;
}

export interface BundleSplitResult {
  subtotalSpecialistsCents: number;
  apexFeeCents: number;
  totalCents: number;
  perSpecialist: PerSpecialistSplit[];
}

export function calculateBundleSplit(
  items: BundleItem[],
  feePercent: number,
): BundleSplitResult {
  const perSpecialist: PerSpecialistSplit[] = items.map((item) => ({
    doctorId: item.doctorId,
    specialistCents: item.priceCents,
    apexFeeCents: Math.round(item.priceCents * (feePercent / 100)),
  }));

  const subtotalSpecialistsCents = items.reduce((acc, it) => acc + it.priceCents, 0);
  const apexFeeCents = perSpecialist.reduce((acc, it) => acc + it.apexFeeCents, 0);
  const totalCents = subtotalSpecialistsCents + apexFeeCents;

  return { subtotalSpecialistsCents, apexFeeCents, totalCents, perSpecialist };
}
