'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ApexEventRow } from '@/lib/apex-proactive/types';

interface ApexEventsCtx {
  events: ApexEventRow[];
  loading: boolean;
  refresh: () => Promise<void>;
  dismiss: (id: string) => Promise<void>;
  markSeen: (id: string) => Promise<void>;
}

const Ctx = createContext<ApexEventsCtx | null>(null);

interface Props {
  children: React.ReactNode;
  pollMs?: number;
}

export function ApexEventsProvider({ children, pollMs = 60000 }: Props) {
  const [events, setEvents] = useState<ApexEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/apex/events', { cache: 'no-store' });
      const json = (await res.json()) as { events: ApexEventRow[] };
      setEvents(json.events ?? []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  const dismiss = useCallback(async (id: string) => {
    await fetch(`/api/apex/events/${id}/dismiss`, { method: 'POST' });
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const markSeen = useCallback(async (id: string) => {
    await fetch(`/api/apex/events/${id}/seen`, { method: 'POST' });
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, seen_at: new Date().toISOString() } : e)));
  }, []);

  // Poll only when tab is visible
  useEffect(() => {
    const startPoll = () => {
      if (intervalRef.current) return;
      intervalRef.current = setInterval(() => { void refresh(); }, pollMs);
    };
    const stopPoll = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        void refresh();
        startPoll();
      } else {
        stopPoll();
      }
    };
    void refresh();
    if (document.visibilityState === 'visible') startPoll();
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      stopPoll();
    };
  }, [refresh, pollMs]);

  const value = useMemo(
    () => ({ events, loading, refresh, dismiss, markSeen }),
    [events, loading, refresh, dismiss, markSeen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApexEventsContext(): ApexEventsCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApexEventsContext must be used within <ApexEventsProvider>');
  return ctx;
}
