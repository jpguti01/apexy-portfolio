import { useEffect, useState } from 'react';

const STORAGE_KEY = 'apex.changelog.lastSeenAt';
const VERSION_STORAGE_KEY = 'apex.changelog.lastSeenVersion';

type ChangelogVersionInput = string | readonly string[] | undefined;

function normalizeVersions(input: ChangelogVersionInput): string[] {
  if (!input) return [];
  return typeof input === 'string' ? [input] : input.filter(Boolean);
}

function versionDateMs(version: string): number {
  const [date] = version.split(':');
  return new Date(date).getTime();
}

function countVersionsAfterDate(versions: readonly string[], date: string): number {
  const lastSeenMs = new Date(date).getTime();
  if (!Number.isFinite(lastSeenMs)) return versions.length;
  return versions.filter((version) => {
    const ms = version.includes(':') ? versionDateMs(version) : new Date(version).getTime();
    return Number.isFinite(ms) && lastSeenMs < ms;
  }).length;
}

function countUnseenVersions(versions: readonly string[]): number {
  if (versions.length === 0) return 0;

  const latestVersion = versions[0];
  const seenVersion = localStorage.getItem(VERSION_STORAGE_KEY);
  if (seenVersion) {
    if (seenVersion === latestVersion) return 0;
    const seenIndex = versions.indexOf(seenVersion);
    if (seenIndex >= 0) return seenIndex;
    const lastSeen = localStorage.getItem(STORAGE_KEY);
    return lastSeen ? countVersionsAfterDate(versions, lastSeen) : versions.length;
  }

  const lastSeen = localStorage.getItem(STORAGE_KEY);
  if (lastSeen) {
    return countVersionsAfterDate(versions, lastSeen);
  }

  return versions.length;
}

export function useChangelogUnseen(latestEntryDate?: ChangelogVersionInput): {
  unseen: boolean;
  unseenCount: number;
  markSeen: () => void;
} {
  const [unseen, setUnseen] = useState(false); // sempre false no SSR
  const [unseenCount, setUnseenCount] = useState(0);

  useEffect(() => {
    const versions = normalizeVersions(latestEntryDate);
    if (versions.length === 0) {
      setUnseen(false);
      setUnseenCount(0);
      return;
    }
    try {
      const count = typeof latestEntryDate === 'string'
        ? latestEntryDate.includes(':')
          ? localStorage.getItem(VERSION_STORAGE_KEY) === latestEntryDate
            ? 0
            : 1
          : countUnseenVersions(versions)
        : countUnseenVersions(versions);
      setUnseenCount(count);
      setUnseen(count > 0);
    } catch {
      setUnseen(false);
      setUnseenCount(0);
    }
  }, [latestEntryDate]);

  function markSeen() {
    const versions = normalizeVersions(latestEntryDate);
    const latestVersion = versions[0];
    try {
      if (latestVersion?.includes(':')) {
        localStorage.setItem(VERSION_STORAGE_KEY, latestVersion);
        localStorage.setItem(STORAGE_KEY, new Date().toISOString());
      } else {
        localStorage.setItem(STORAGE_KEY, new Date().toISOString());
      }
    } catch {
      // ignore (private mode / quota)
    }
    setUnseen(false);
    setUnseenCount(0);
  }

  return { unseen, unseenCount, markSeen };
}
