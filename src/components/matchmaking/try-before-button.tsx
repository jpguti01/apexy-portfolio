'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';

interface Props {
  doctorId: string;
  briefId?: string | null;
}

const ANON_KEY = 'apx_anon_id';

function getOrCreateAnonId(): string {
  if (typeof window === 'undefined') return '';
  let id = window.localStorage.getItem(ANON_KEY);
  if (!id) {
    id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    window.localStorage.setItem(ANON_KEY, id);
  }
  return id;
}

export function TryBeforeYouBuyButton({ doctorId, briefId }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const anonId = getOrCreateAnonId();
      const res = await fetch('/api/tbyb/start', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          doctor_id: doctorId,
          ...(briefId ? { brief_id: briefId } : {}),
          ...(anonId ? { anon_session_id: anonId } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.session_id) {
        throw new Error(json.error ?? 'failed');
      }
      router.push(`/tbyb/${json.session_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'erro');
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className="text-xs text-brand-primary inline-flex items-center gap-1 hover:underline disabled:opacity-50"
      >
        {busy ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
        Conversar antes
      </button>
      {error && <span className="text-[10px] text-red-400 ml-2">{error}</span>}
    </>
  );
}
