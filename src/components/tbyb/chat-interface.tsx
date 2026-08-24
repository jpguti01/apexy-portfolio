'use client';
import { useEffect, useRef, useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import type { TbybMessage, TbybStatus } from '@/lib/marketplace/tbyb';
import { SessionStatus } from './session-status';

interface Props {
  sessionId: string;
  initialMessages: TbybMessage[];
  initialStatus: TbybStatus;
  doctorName: string;
}

export function ChatInterface({ sessionId, initialMessages, initialStatus, doctorName }: Props) {
  const [messages, setMessages] = useState<TbybMessage[]>(initialMessages);
  const [status, setStatus] = useState<TbybStatus>(initialStatus);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending || status !== 'active') return;
    setSending(true);
    setError(null);

    // Optimistic: adiciona mensagem do paciente
    const tempPatient: TbybMessage = {
      id: `temp-${Date.now()}`,
      session_id: sessionId,
      role: 'patient',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, tempPatient]);
    setInput('');

    try {
      const res = await fetch('/api/tbyb/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, message: text }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'failed');

      const apexMessage: TbybMessage = {
        id: `apex-${Date.now()}`,
        session_id: sessionId,
        role: 'apex',
        content: json.reply,
        created_at: new Date().toISOString(),
      };
      setMessages((m) => [...m, apexMessage]);
      setStatus(json.status as TbybStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'erro');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)]">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm">
          Conversa preliminar com <strong>{doctorName}</strong>
        </p>
        <SessionStatus status={status} />
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 px-1 pb-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'patient' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm whitespace-pre-line ${
                m.role === 'patient'
                  ? 'bg-brand-primary text-bg-app'
                  : m.role === 'system'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                    : 'bg-[var(--material-card)] text-text-primary border border-[var(--color-border)]'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-[var(--material-card)] border border-[var(--color-border)] px-3 py-2 rounded-2xl">
              <Loader2 size={14} className="animate-spin text-text-muted" />
            </div>
          </div>
        )}
      </div>

      {status === 'active' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex gap-2 pt-3 border-t border-[var(--color-border)]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Conta o que você quer saber..."
            disabled={sending}
            maxLength={2000}
            className="flex-1 text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-full px-4 py-2.5"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 rounded-full bg-brand-primary text-bg-app disabled:opacity-50 inline-flex items-center gap-1"
          >
            <Send size={14} />
          </button>
        </form>
      )}
      {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
    </div>
  );
}
