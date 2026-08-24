export const MONTHLY_SAVE_CAP = 2

export function computeSaveCost(savesUsedThisMonth: number): number {
  if (savesUsedThisMonth <= 0) return 20
  if (savesUsedThisMonth === 1) return 40
  return 80
}
