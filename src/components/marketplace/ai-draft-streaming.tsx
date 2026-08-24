'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

interface Props {
  kind: 'blog' | 'recipe' | 'workout';
  briefing: string;
  options?: { tone?: string; length?: string };
  onComplete: (text: string) => void;
  onError: (msg: string) => void;
}

export function AiDraftStreaming({ kind, briefing, options, onComplete, onError }: Props) {
  const t = useTranslations('doctor.marketplace.ai_draft');
  const [text, setText] = useState('');

  useEffect(() => {
    let cancelled = false;
    let buffer = '';

    fetch('/api/apex/doctor/draft', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind, briefing, options }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as {
            error?: string;
            reason?: string;
          };
          const msg = j.reason ? `${j.error}:${j.reason}` : (j.error ?? `http_${res.status}`);
          throw new Error(msg);
        }
        if (!res.body) throw new Error('no_body');

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6);
            if (data === '[DONE]') return;
            try {
              const parsed = JSON.parse(data) as {
                type: string;
                delta?: string;
                text?: string;
                message?: string;
              };
              if (parsed.type === 'text' && parsed.delta) {
                if (cancelled) return;
                setText((prev) => prev + parsed.delta);
              } else if (parsed.type === 'final' && parsed.text !== undefined) {
                if (cancelled) return;
                onComplete(parsed.text);
                return;
              } else if (parsed.type === 'error') {
                if (cancelled) return;
                onError(parsed.message ?? 'unknown_error');
                return;
              }
            } catch {
              /* linha malformada */
            }
          }
        }
      })
      .catch((e) => {
        if (!cancelled) onError(e instanceof Error ? e.message : 'fetch_failed');
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="apex-card p-4 max-h-80 overflow-y-auto">
      <p className="text-[10px] uppercase tracking-wider text-text-muted mb-2">
        {t('writing')}
      </p>
      <pre className="text-xs whitespace-pre-wrap font-body text-text-primary">
        {text || '...'}
      </pre>
    </div>
  );
}
