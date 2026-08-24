'use client';
import { useApexEventsContext } from '../apex-events-provider';
import type { ApexEventRow } from '@/lib/apex-proactive/types';

// pollMs kept on the signature for backward compat but ignored — polling now lives at the provider level.
export function useApexEvents(_pollMs?: number) {
  void _pollMs;
  const { events, loading, refresh, dismiss, markSeen } = useApexEventsContext();
  const banner = events.find((e: ApexEventRow) => e.surface === 'banner' && !e.dismissed_at) ?? null;
  const card = events.find((e: ApexEventRow) => e.surface === 'card' && !e.dismissed_at) ?? null;
  const unreadCount = events.filter((e: ApexEventRow) => !e.seen_at).length;
  return { events, banner, card, unreadCount, loading, dismiss, markSeen, refresh };
}
