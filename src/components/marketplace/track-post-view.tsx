// src/components/marketplace/track-post-view.tsx
'use client';
import { useEffect, useRef } from 'react';

interface Props {
  contentKind: 'blog'|'portfolio'|'recipe'|'workout'|'lesson'|'short'|'profile';
  contentId: string;
  doctorId: string;
}

export function TrackPostView({ contentKind, contentId, doctorId }: Props) {
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;

    const url = new URL(window.location.href);
    const utm_source = url.searchParams.get('utm_source');
    const utm_medium = url.searchParams.get('utm_medium');
    const utm_campaign = url.searchParams.get('utm_campaign');

    const payload = JSON.stringify({
      content_kind: contentKind,
      content_id: contentId,
      doctor_id: doctorId,
      utm_source,
      utm_medium,
      utm_campaign,
    });

    // Beacon API se disponível (não-bloqueante, fire-and-forget)
    if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/marketplace/track-view', blob);
      return;
    }

    // Fallback: fetch keepalive
    fetch('/api/marketplace/track-view', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {
      // silently fail — tracking não bloqueia UX
    });
  }, [contentKind, contentId, doctorId]);

  return null;
}
