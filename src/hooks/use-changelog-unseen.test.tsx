import { describe, expect, it, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useChangelogUnseen } from './use-changelog-unseen';

const DATE_KEY = 'apex.changelog.lastSeenAt';
const VERSION_KEY = 'apex.changelog.lastSeenVersion';
const LATEST_VERSION = '2026-06-25:2026-06-25-central-novidades';

describe('useChangelogUnseen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns unseen=false when no latest entry', () => {
    const { result } = renderHook(() => useChangelogUnseen(undefined));
    expect(result.current.unseen).toBe(false);
    expect(result.current.unseenCount).toBe(0);
  });

  it('returns unseen=true when never opened using legacy date mode', () => {
    const { result } = renderHook(() => useChangelogUnseen('2026-04-28'));
    expect(result.current.unseen).toBe(true);
    expect(result.current.unseenCount).toBe(1);
  });

  it('returns unseen=false when last seen is after latest entry in legacy date mode', () => {
    localStorage.setItem(DATE_KEY, new Date('2026-04-30T10:00:00Z').toISOString());
    const { result } = renderHook(() => useChangelogUnseen('2026-04-28'));
    expect(result.current.unseen).toBe(false);
    expect(result.current.unseenCount).toBe(0);
  });

  it('returns unseen=true when last seen is before latest entry, even with mixed ISO/date formats', () => {
    localStorage.setItem(DATE_KEY, '2026-04-29T15:30:00.000Z');
    const { result } = renderHook(() => useChangelogUnseen('2026-04-30'));
    expect(result.current.unseen).toBe(true);
    expect(result.current.unseenCount).toBe(1);
  });

  it('stores the legacy seen timestamp when latest entry is only a date', () => {
    const { result } = renderHook(() => useChangelogUnseen('2026-04-28'));
    expect(result.current.unseen).toBe(true);
    act(() => result.current.markSeen());
    expect(result.current.unseen).toBe(false);
    expect(result.current.unseenCount).toBe(0);
    expect(localStorage.getItem(DATE_KEY)).toBeTruthy();
  });

  it('returns unseen=true for an exact release version that was never seen', () => {
    localStorage.setItem(DATE_KEY, new Date('2026-06-25T10:00:00Z').toISOString());
    const { result } = renderHook(() => useChangelogUnseen(LATEST_VERSION));
    expect(result.current.unseen).toBe(true);
    expect(result.current.unseenCount).toBe(1);
  });

  it('stores and compares the exact release version', () => {
    const { result, rerender } = renderHook(
      ({ latestVersion }) => useChangelogUnseen(latestVersion),
      { initialProps: { latestVersion: LATEST_VERSION } },
    );
    expect(result.current.unseen).toBe(true);
    expect(result.current.unseenCount).toBe(1);

    act(() => result.current.markSeen());
    expect(result.current.unseen).toBe(false);
    expect(result.current.unseenCount).toBe(0);
    expect(localStorage.getItem(VERSION_KEY)).toBe(LATEST_VERSION);

    rerender({ latestVersion: LATEST_VERSION });
    expect(result.current.unseen).toBe(false);
    expect(result.current.unseenCount).toBe(0);

    rerender({ latestVersion: '2026-06-25:2026-06-25-idiomas-unidades' });
    expect(result.current.unseen).toBe(true);
    expect(result.current.unseenCount).toBe(1);
  });

  it('counts all unseen release versions until the stored version is reached', () => {
    const versions = [
      '2026-08-13:2026-08-13-theme-surfaces',
      '2026-08-12:2026-08-12-marketplace-flow',
      '2026-08-11:2026-08-11-agenda-modal',
    ];
    localStorage.setItem(VERSION_KEY, versions[2]!);

    const { result } = renderHook(() => useChangelogUnseen(versions));

    expect(result.current.unseen).toBe(true);
    expect(result.current.unseenCount).toBe(2);
  });

  it('marks the latest version as seen when using a release list', () => {
    const versions = [
      '2026-08-13:2026-08-13-theme-surfaces',
      '2026-08-12:2026-08-12-marketplace-flow',
    ];
    const { result } = renderHook(() => useChangelogUnseen(versions));
    expect(result.current.unseenCount).toBe(2);

    act(() => result.current.markSeen());

    expect(localStorage.getItem(VERSION_KEY)).toBe(versions[0]);
    expect(result.current.unseen).toBe(false);
    expect(result.current.unseenCount).toBe(0);
  });

  it('falls back to the seen date when the stored exact version is no longer in the list', () => {
    const versions = [
      '2026-08-13:2026-08-13-theme-surfaces',
      '2026-08-12:2026-08-12-marketplace-flow',
      '2026-08-11:2026-08-11-agenda-modal',
    ];
    localStorage.setItem(VERSION_KEY, '2026-01-01:old-release');
    localStorage.setItem(DATE_KEY, '2026-08-12T18:00:00.000Z');

    const { result } = renderHook(() => useChangelogUnseen(versions));

    expect(result.current.unseen).toBe(true);
    expect(result.current.unseenCount).toBe(1);
  });

  it('does not throw when localStorage is unavailable', () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error('blocked');
    };
    try {
      const { result } = renderHook(() => useChangelogUnseen('2026-04-28'));
      expect(result.current.unseen).toBe(false);
      expect(result.current.unseenCount).toBe(0);
    } finally {
      Storage.prototype.getItem = original;
    }
  });
});
