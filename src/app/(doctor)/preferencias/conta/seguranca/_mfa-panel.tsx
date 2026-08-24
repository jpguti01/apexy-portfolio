'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Loader2, QrCode, ShieldCheck, ShieldOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface MfaFactor {
  id: string;
  friendly_name?: string | null;
  factor_type?: string | null;
  status?: string | null;
  created_at?: string | null;
}

interface Enrollment {
  id: string;
  qrCode: string | null;
  secret: string | null;
}

export function MfaPanel() {
  const supabase = createClient();
  const [factors, setFactors] = useState<MfaFactor[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadFactors() {
    setLoading(true);
    setError(null);
    try {
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      setFactors(((data?.totp ?? []) as MfaFactor[]).filter((f) => f.status !== 'unverified'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não conseguimos carregar a proteção em 2 fatores.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFactors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeFactor = factors.find((factor) => factor.status === 'verified') ?? null;

  async function startEnrollment() {
    setEnrolling(true);
    setError(null);
    setMessage(null);
    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Apexy Authenticator',
      });
      if (enrollError) throw enrollError;
      const payload = data as { id?: string; totp?: { qr_code?: string; secret?: string } } | null;
      if (!payload?.id) throw new Error('O provedor não retornou o fator TOTP.');
      setEnrollment({
        id: payload.id,
        qrCode: payload.totp?.qr_code ?? null,
        secret: payload.totp?.secret ?? null,
      });
      setCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao iniciar a autenticação de 2 fatores.');
    } finally {
      setEnrolling(false);
    }
  }

  async function verifyEnrollment() {
    if (!enrollment || code.trim().length < 6) return;
    setVerifying(true);
    setError(null);
    setMessage(null);
    try {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: enrollment.id,
      });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: enrollment.id,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (verifyError) throw verifyError;
      setEnrollment(null);
      setCode('');
      setMessage('Autenticação de 2 fatores ativada com sucesso.');
      await loadFactors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido. Confira o app autenticador e tente novamente.');
    } finally {
      setVerifying(false);
    }
  }

  async function disableFactor() {
    if (!activeFactor) return;
    if (!confirm('Desativar autenticação de 2 fatores desta conta?')) return;
    setError(null);
    setMessage(null);
    try {
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({
        factorId: activeFactor.id,
      });
      if (unenrollError) throw unenrollError;
      setMessage('Autenticação de 2 fatores desativada.');
      await loadFactors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível desativar o fator.');
    }
  }

  return (
    <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-brand-primary" />
            <h3 className="heading-card text-sm">Autenticação de 2 fatores</h3>
          </div>
          <p className="text-[11px] text-text-muted mt-0.5">
            Proteja a conta com códigos TOTP de 6 dígitos no Google Authenticator, 1Password, Authy ou app similar.
          </p>
        </div>
        {activeFactor ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-2.5 py-1 text-[11px] font-medium text-brand-primary">
            <CheckCircle2 size={12} /> Ativo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-2.5 py-1 text-[11px] text-text-muted">
            <ShieldOff size={12} /> Não configurado
          </span>
        )}
      </header>

      {loading ? (
        <p className="inline-flex items-center gap-2 text-sm text-text-muted">
          <Loader2 size={14} className="animate-spin" /> Carregando proteção da conta...
        </p>
      ) : activeFactor ? (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] px-4 py-3">
          <div>
            <p className="text-sm font-medium text-text-primary">
              {activeFactor.friendly_name || 'App autenticador'}
            </p>
            <p className="text-[11px] text-text-muted mt-0.5">
              Ativado{activeFactor.created_at ? ` em ${new Date(activeFactor.created_at).toLocaleDateString('pt-BR')}` : ''}.
            </p>
          </div>
          <button onClick={() => void disableFactor()} className="btn-secondary px-3 py-2 text-xs text-danger">
            Desativar
          </button>
        </div>
      ) : enrollment ? (
        <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-5 rounded-input border border-brand-primary/30 bg-brand-primary/5 p-4">
          <div className="min-h-[180px] rounded-input bg-white p-3 grid place-items-center">
            {enrollment.qrCode ? (
              // Supabase returns a data URL SVG/PNG for the QR code.

              <img src={enrollment.qrCode} alt="QR code para autenticação de 2 fatores" className="size-40" />
            ) : (
              <QrCode size={48} className="text-neutral-900" />
            )}
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-text-primary">1. Escaneie o QR code</p>
              <p className="text-[12px] text-text-muted mt-0.5">
                Depois digite o código de 6 dígitos gerado pelo app para concluir.
              </p>
            </div>
            {enrollment.secret && (
              <div>
                <p className="label-eyebrow mb-1">Chave manual</p>
                <code className="block rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-[12px] text-text-primary break-all">
                  {enrollment.secret}
                </code>
              </div>
            )}
            <label className="block">
              <span className="label-eyebrow block mb-1.5">Código de verificação</span>
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                className="w-full max-w-[180px] bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none tracking-[0.2em]"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => void verifyEnrollment()}
                disabled={verifying || code.length < 6}
                className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {verifying ? <Loader2 size={12} className="animate-spin" /> : <KeyRound size={12} />}
                Confirmar e ativar
              </button>
              <button onClick={() => setEnrollment(null)} className="btn-secondary px-4 py-2 text-sm">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={() => void startEnrollment()}
          disabled={enrolling}
          className="btn-primary w-auto px-5 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          {enrolling ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
          Ativar 2 fatores
        </button>
      )}

      {message && <p className="text-xs text-brand-primary">{message}</p>}
      {error && (
        <p className="text-xs text-danger inline-flex items-center gap-1.5">
          <AlertTriangle size={12} /> {error}
        </p>
      )}
    </section>
  );
}
