'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Sparkles, Loader2 } from 'lucide-react';

type Step = 1 | 2 | 3;

const SPECIALTIES = [
  { value: 'nutricionista', label: 'Nutricionista' },
  { value: 'personal_trainer', label: 'Personal Trainer' },
  { value: 'medico', label: 'Médico' },
  { value: 'psicologo', label: 'Psicólogo' },
  { value: 'fisioterapeuta', label: 'Fisioterapeuta' },
] as const;

const MODES = [
  { value: 'any', label: 'Tanto faz' },
  { value: 'online', label: 'Online' },
  { value: 'presencial', label: 'Presencial' },
] as const;

interface FormState {
  specialty: typeof SPECIALTIES[number]['value'];
  goal: string;
  restrictions: string;
  preferences: string;
  city: string;
  consultation_mode: typeof MODES[number]['value'];
  budget_max: string;
}

const EMPTY: FormState = {
  specialty: 'nutricionista',
  goal: '',
  restrictions: '',
  preferences: '',
  city: '',
  consultation_mode: 'any',
  budget_max: '',
};

export function MatchForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/matchmaking/score', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          specialty: form.specialty,
          goal: form.goal.trim(),
          restrictions: form.restrictions.trim() || null,
          preferences: form.preferences.trim() || null,
          city: form.city.trim() || null,
          consultation_mode: form.consultation_mode,
          budget_max_cents: form.budget_max ? Math.round(parseFloat(form.budget_max.replace(',', '.')) * 100) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'failed');
      router.push(`/matchmaking/resultado?brief=${json.brief_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'failed');
    } finally {
      setBusy(false);
    }
  };

  const progressPct = step === 1 ? 33 : step === 2 ? 66 : 100;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="h-1 bg-[var(--material-control)] rounded-full overflow-hidden">
          <div className="h-full bg-brand-primary transition-all" style={{ width: `${progressPct}%` }} />
        </div>
        <p className="text-[10px] text-text-muted text-right">Passo {step} de 3</p>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-muted block mb-1">O que você procura?</label>
            <div className="grid grid-cols-2 gap-2">
              {SPECIALTIES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, specialty: s.value }))}
                  className={`text-sm px-3 py-2 rounded-full border transition-colors ${
                    form.specialty === s.value
                      ? 'bg-brand-primary-soft-15 border-brand-primary text-brand-primary font-medium'
                      : 'border-[var(--color-border)] text-text-muted'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-text-muted block mb-1">Qual seu objetivo principal?</label>
            <textarea
              value={form.goal}
              onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}
              placeholder="Ex: Perder 8kg sustentável até dezembro, focando em melhorar disposição"
              maxLength={500}
              rows={4}
              className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
            />
            <p className="text-[10px] text-text-muted mt-1">{form.goal.length}/500 — mín 5 chars</p>
          </div>
          <button
            type="button"
            onClick={() => setStep(2)}
            disabled={form.goal.trim().length < 5}
            className="w-full text-sm py-2.5 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50 inline-flex items-center justify-center gap-1"
          >
            Continuar <ChevronRight size={14} />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-muted block mb-1">Tem alguma restrição ou condição? <span className="text-text-muted/70">(opcional)</span></label>
            <textarea
              value={form.restrictions}
              onChange={(e) => setForm((f) => ({ ...f, restrictions: e.target.value }))}
              placeholder="Ex: Diabetes tipo 2, vegetariano, lesão no joelho"
              maxLength={1000}
              rows={3}
              className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted block mb-1">Preferências de abordagem? <span className="text-text-muted/70">(opcional)</span></label>
            <textarea
              value={form.preferences}
              onChange={(e) => setForm((f) => ({ ...f, preferences: e.target.value }))}
              placeholder="Ex: Profissional acolhedor, sem dietas restritivas, foco em hábitos"
              maxLength={500}
              rows={3}
              className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(1)} className="text-sm text-text-muted px-4 py-2.5">Voltar</button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="flex-1 text-sm py-2.5 rounded-full bg-brand-primary text-bg-app font-medium inline-flex items-center justify-center gap-1"
            >
              Continuar <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-muted block mb-1">Cidade <span className="text-text-muted/70">(opcional)</span></label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              placeholder="Ex: São Paulo"
              className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted block mb-1">Modalidade preferida</label>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, consultation_mode: m.value }))}
                  className={`text-sm px-3 py-2 rounded-full border transition-colors ${
                    form.consultation_mode === m.value
                      ? 'bg-brand-primary-soft-15 border-brand-primary text-brand-primary font-medium'
                      : 'border-[var(--color-border)] text-text-muted'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-text-muted block mb-1">Orçamento máx por consulta (R$) <span className="text-text-muted/70">(opcional)</span></label>
            <input
              type="number"
              value={form.budget_max}
              onChange={(e) => setForm((f) => ({ ...f, budget_max: e.target.value }))}
              placeholder="Ex: 250"
              min={0}
              className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
            />
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(2)} className="text-sm text-text-muted px-4 py-2.5">Voltar</button>
            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="flex-1 text-sm py-2.5 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50 inline-flex items-center justify-center gap-1"
            >
              {busy ? <><Loader2 size={14} className="animate-spin" /> Buscando...</> : <><Sparkles size={14} /> Encontrar profissional</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
