'use client';

import { useEffect, useState, useRef } from 'react';

const CHATWOOT_BASE_URL = process.env.NEXT_PUBLIC_CHATWOOT_BASE_URL ?? '';
const SECRET = process.env.NEXT_PUBLIC_CHATWOOT_DASHBOARD_SECRET ?? '';

type Patient = { patient_id: string; name: string; phone: string };
type Summary = {
  name: string;
  ageYears: number | null;
  goal: string | null;
  doctorName: string | null;
  activePlanTitle: string | null;
  nextAppointmentDate: string | null;
  financialStatus: string;
};
type ChatMsg = { role: 'user' | 'assistant'; text: string };

export default function WidgetClinicoPage() {
  const [status, setStatus] = useState<'waiting' | 'loading' | 'ready' | 'no_patient' | 'error'>('waiting');
  const [errorMsg, setErrorMsg] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const lastKey = useRef<string>('');
  const lastArgs = useRef<{ email: string; phone: string; convId: number } | null>(null);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      // valida origem
      if (CHATWOOT_BASE_URL && ev.origin !== CHATWOOT_BASE_URL) return;

      const data = ev.data as
        | {
            event?: string;
            data?: {
              currentAgent?: { email?: string };
              contact?: { phone_number?: string };
              conversation?: { id?: number };
            };
          }
        | undefined;

      if (!data || data.event !== 'appContext') return;
      const email = data.data?.currentAgent?.email;
      const phone = data.data?.contact?.phone_number;
      const convId = data.data?.conversation?.id;
      if (!email || !phone || typeof convId !== 'number') return;

      const key = `${convId}:${phone}`;
      if (lastKey.current === key) return;
      lastKey.current = key;
      // reset before re-init
      setSessionId(null);
      setPatient(null);
      setSummary(null);
      setMessages([]);
      setStatus('loading');
      lastArgs.current = { email, phone, convId };
      void fetchInit({ email, phone, convId });
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  async function fetchInit(args: { email: string; phone: string; convId: number }) {
    try {
      const res = await fetch('/api/clinico/widget/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SECRET}` },
        body: JSON.stringify({
          agent_email: args.email,
          contact_phone: args.phone,
          conversation_id: args.convId,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setErrorMsg(`${res.status}: ${body.error ?? 'erro'}`);
        setStatus('error');
        return;
      }
      const data = (await res.json()) as {
        session_id: string | null;
        patient: Patient | null;
        summary: Summary | null;
      };
      if (!data.session_id || !data.patient) {
        setStatus('no_patient');
        return;
      }
      setSessionId(data.session_id);
      setPatient(data.patient);
      setSummary(data.summary);
      setStatus('ready');
    } catch (err) {
      setErrorMsg(String(err));
      setStatus('error');
    }
  }

  async function sendMessage() {
    if (!input.trim() || !sessionId || sending) return;
    const text = input.trim();
    setInput('');
    setMessages((m) => [...m, { role: 'user', text }]);
    setSending(true);
    try {
      const res = await fetch('/api/clinico/widget/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SECRET}` },
        body: JSON.stringify({ session_id: sessionId, user_message: text }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) {
        setMessages((m) => [...m, { role: 'assistant', text: `(erro: ${data.error ?? res.status})` }]);
      } else {
        setMessages((m) => [...m, { role: 'assistant', text: data.text ?? '' }]);
      }
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', text: `(erro: ${String(err)})` }]);
    } finally {
      setSending(false);
    }
  }

  if (status === 'waiting') return <div style={{ padding: 16 }}>Aguardando contexto do Chatwoot...</div>;
  if (status === 'loading') return <div style={{ padding: 16 }}>Carregando paciente...</div>;
  if (status === 'no_patient') return <div style={{ padding: 16 }}>Contato sem cadastro no Apex. Chat desabilitado.</div>;
  if (status === 'error') return (
    <div style={{ padding: 16 }}>
      <p>Erro: {errorMsg}</p>
      <button
        onClick={() => {
          if (lastArgs.current) {
            setStatus('loading');
            setErrorMsg('');
            void fetchInit(lastArgs.current);
          }
        }}
        style={{
          padding: '6px 12px',
          background: '#d4f56a',
          color: '#fff',
          border: 0,
          borderRadius: 4,
          cursor: 'pointer',
          marginTop: 8,
        }}
      >
        Tentar novamente
      </button>
    </div>
  );

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', height: '100vh', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid #333' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>{patient?.name}</h2>
        {summary && (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 13, lineHeight: 1.6 }}>
            {summary.ageYears !== null && <li>Idade: {summary.ageYears} anos</li>}
            {summary.goal && <li>Objetivo: {summary.goal}</li>}
            {summary.doctorName && <li>Médico: {summary.doctorName}</li>}
            {summary.activePlanTitle && <li>Plano: {summary.activePlanTitle}</li>}
            {summary.nextAppointmentDate && <li>Próxima consulta: {summary.nextAppointmentDate}</li>}
            <li>Financeiro: {summary.financialStatus}</li>
          </ul>
        )}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', marginBottom: 12 }}>
        {messages.length === 0 && (
          <div style={{ color: '#888', fontSize: 13 }}>
            Pergunte algo sobre o paciente. Exemplos: &ldquo;como ela tá em relação ao plano?&rdquo;, &ldquo;resume os últimos 30 dias&rdquo;.
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              marginBottom: 8,
              padding: 8,
              background: m.role === 'user' ? '#607d13' : '#222',
              borderRadius: 6,
              fontSize: 13,
              whiteSpace: 'pre-wrap',
            }}
          >
            {m.text}
          </div>
        ))}
        {sending && <div style={{ color: '#888', fontSize: 12 }}>Apex está pensando...</div>}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Pergunte algo..."
          disabled={sending}
          style={{
            flex: 1,
            padding: 8,
            background: '#0a0a0a',
            border: '1px solid #333',
            color: '#fafafa',
            borderRadius: 4,
            fontSize: 13,
          }}
        />
        <button
          onClick={sendMessage}
          disabled={sending || !input.trim()}
          style={{
            padding: '8px 16px',
            background: '#d4f56a',
            color: '#fff',
            border: 0,
            borderRadius: 4,
            cursor: sending ? 'not-allowed' : 'pointer',
          }}
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
