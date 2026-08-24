'use client';

import { useState } from 'react';
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter';
import {
  PASSWORD_MIN_LENGTH,
  evaluatePasswordStrength,
  getLocalPasswordPolicyFailure,
} from '@/lib/security/password-strength';
import { useCriticalAction } from '../../_components/hooks/use-critical-action';
import { CriticalConfirmModal } from '../../_components/critical-confirm-modal';

export function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmNext, setConfirmNext] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const action = useCriticalAction({
    title: 'Alterar senha?',
    body: 'Sua senha será alterada. Você continuará logado nesta sessão.',
    confirmLabel: 'Alterar',
    variant: 'warning',
    actionKey: 'password_change',
    onConfirm: async () => {
      setErrorMsg(null);
      const res = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current, next }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error((j as { error?: string }).error ?? 'Erro');
      }
      setCurrent(''); setNext(''); setConfirmNext('');
    },
  });

  const nextStrength = evaluatePasswordStrength(next);
  const validates = current.length > 0 && nextStrength.isPolicyCompliant && next === confirmNext && current !== next;

  function trigger() {
    if (next !== confirmNext) { setErrorMsg('Confirmação não bate'); return; }
    const policyFailure = getLocalPasswordPolicyFailure(next);
    if (policyFailure === 'password_too_short') { setErrorMsg('Nova senha precisa ter pelo menos 12 caracteres'); return; }
    if (policyFailure === 'password_too_simple') { setErrorMsg('Use maiuscula, minuscula, numero, simbolo e evite sequencias obvias'); return; }
    if (current === next) { setErrorMsg('Nova senha deve ser diferente'); return; }
    setErrorMsg(null);
    action.trigger();
  }

  return (
    <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
      <header>
        <h3 className="heading-card text-sm">Alterar senha</h3>
        <p className="text-[11px] text-text-muted mt-0.5">Minimo 12 caracteres, com letras, numero, simbolo e diferente da atual.</p>
      </header>

      <div className="space-y-3 max-w-md">
        <PwField label="Senha atual" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PwField label="Nova senha" value={next} onChange={setNext} autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} />
        <PwField label="Confirmar nova senha" value={confirmNext} onChange={setConfirmNext} autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} />
        <PasswordStrengthMeter password={next} confirmPassword={confirmNext} />
      </div>

      {errorMsg && <p className="text-xs text-danger">{errorMsg}</p>}

      <button onClick={trigger} disabled={!validates} className="btn-primary w-auto px-5 py-2 text-sm disabled:opacity-50">
        Alterar senha
      </button>

      <CriticalConfirmModal {...action.modalProps} />
    </section>
  );
}

function PwField({
  label, value, onChange, autoComplete, minLength,
}: { label: string; value: string; onChange: (v: string) => void; autoComplete: string; minLength?: number }) {
  return (
    <label className="block">
      <span className="label-eyebrow block mb-1.5">{label}</span>
      <input
        type="password" value={value} onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        minLength={minLength}
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none"
      />
    </label>
  );
}
