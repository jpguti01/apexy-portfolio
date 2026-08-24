'use client';
import { useEffect, useRef, useState } from 'react';
import { useApexEvents } from './hooks/use-apex-events';
import { ApexToast } from './apex-toast';
import type { ApexEventRow } from '@/lib/apex-proactive/types';

export function ApexToastHost() {
  const { events, dismiss, markSeen } = useApexEvents();
  const [active, setActive] = useState<ApexEventRow | null>(null);
  const shownRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const next = events.find(
      (e) => e.surface === 'toast' && !e.seen_at && !e.dismissed_at && !shownRef.current.has(e.id)
    );
    if (next) {
      shownRef.current.add(next.id);
      setActive(next);
      // mark seen so the unread badge updates and we do not show it again on refetch
      void markSeen(next.id);
      const t = setTimeout(() => setActive(null), 10000);
      return () => clearTimeout(t);
    }
    return;
  }, [events, markSeen]);

  if (!active) return null;
  return (
    <ApexToast
      event={active}
      onClose={() => setActive(null)}
      onUndo={async () => {
        await fetch(`/api/apex/events/${active.id}/undo`, { method: 'POST' });
        dismiss(active.id);
        setActive(null);
      }}
    />
  );
}
