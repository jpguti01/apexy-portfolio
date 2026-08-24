const SEVEN_DAYS_MS = 7 * 86400_000;

export interface RetentionMemberRow {
  id: string;
  status: string;
  last_seen_at: string | null;
  joined_at: string | null;
}

export interface RetentionMetrics {
  totalMembers: number;
  appInstalledCount: number;
  appActiveCount: number;
  adoptionRatePct: number;
  weeklyActiveRatePct: number;
  appActiveChurnPct: number;
  appInactiveChurnPct: number;
  churnDiffPct: number;
  computedAt: string;
}

function pct(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 100);
}

export function computeRetentionMetrics(
  members: RetentionMemberRow[],
  now: Date = new Date(),
): RetentionMetrics {
  const total = members.length;
  let installed = 0;
  let weekActive = 0;
  let activeBucketTotal = 0;
  let activeBucketChurned = 0;
  let inactiveBucketTotal = 0;
  let inactiveBucketChurned = 0;

  for (const m of members) {
    const seen = m.last_seen_at ? new Date(m.last_seen_at) : null;
    const isAppActive = seen ? now.getTime() - seen.getTime() <= SEVEN_DAYS_MS : false;
    const isInstalled = seen !== null;

    if (isInstalled) installed += 1;
    if (isAppActive) weekActive += 1;

    if (isAppActive) {
      activeBucketTotal += 1;
      if (m.status !== "active") activeBucketChurned += 1;
    } else {
      inactiveBucketTotal += 1;
      if (m.status !== "active") inactiveBucketChurned += 1;
    }
  }

  const appActiveChurnPct = pct(activeBucketChurned, activeBucketTotal);
  const appInactiveChurnPct = pct(inactiveBucketChurned, inactiveBucketTotal);

  return {
    totalMembers: total,
    appInstalledCount: installed,
    appActiveCount: weekActive,
    adoptionRatePct: pct(installed, total),
    weeklyActiveRatePct: pct(weekActive, total),
    appActiveChurnPct,
    appInactiveChurnPct,
    churnDiffPct: Math.max(0, appInactiveChurnPct - appActiveChurnPct),
    computedAt: now.toISOString(),
  };
}
