const UUID_RE = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const BUNDLE_RE = new RegExp(`^bundle_(${UUID_RE})_(\\d+)$`);

export interface ParsedBundleExternalId {
  subscriptionId: string;
  periodN: number;
}

export function formatBundleExternalId(subscriptionId: string, periodN: number): string {
  return `bundle_${subscriptionId}_${periodN}`;
}

export function parseBundleExternalId(externalId: string | null | undefined): ParsedBundleExternalId | null {
  if (!externalId) return null;
  const m = externalId.match(BUNDLE_RE);
  if (!m) return null;
  return { subscriptionId: m[1], periodN: parseInt(m[2], 10) };
}
