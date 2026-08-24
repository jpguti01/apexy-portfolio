'use client'

import { Sparkles } from 'lucide-react'
import { ProScreenShell } from '../pro-screen-shell'
import type { ProForm, SpecialtyOption } from '../types'

interface Props {
  form: ProForm
  setField: <K extends keyof ProForm>(k: K, v: ProForm[K]) => void
  onNext: () => void
  onBack: () => void
  specialtyOptions: SpecialtyOption[]
}

const TAGLINE_LIMIT = 80
const BIO_LIMIT = 240
const MIN_SPECIALTIES = 3
const MAX_SPECIALTIES = 5

export function ProAboutScreen({ form, setField, onNext, onBack, specialtyOptions }: Props) {
  return (
    <ProScreenShell
      step={3}
      totalSteps={5}
      onBack={onBack}
      leftPanel={
        <AboutForm
          form={form}
          setField={setField}
          onNext={onNext}
          specialtyOptions={specialtyOptions}
        />
      }
      rightPanel={<LivePreview form={form} specialtyOptions={specialtyOptions} />}
    />
  )
}

function AboutForm({
  form,
  setField,
  onNext,
  specialtyOptions,
}: {
  form: ProForm
  setField: <K extends keyof ProForm>(k: K, v: ProForm[K]) => void
  onNext: () => void
  specialtyOptions: SpecialtyOption[]
}) {
  const canContinue =
    form.display_name.trim().length > 0 &&
    form.bio.trim().length > 20 &&
    form.specialties.length >= MIN_SPECIALTIES

  function toggleSpecialty(slug: string) {
    if (form.specialties.includes(slug)) {
      setField('specialties', form.specialties.filter((s) => s !== slug))
    } else if (form.specialties.length < MAX_SPECIALTIES) {
      setField('specialties', [...form.specialties, slug])
    }
  }

  return (
    <div className="max-w-md mt-8">
      <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2">
        Passo 3 de 5 · Sobre você
      </p>
      <h2 className="font-syne font-extrabold text-text-primary text-[28px] md:text-[34px] leading-[1.05]">
        Quem você é
        <br />
        e como atende
      </h2>
      <p className="text-sm text-text-muted mt-3 leading-relaxed">
        Isso vira seu perfil público no Marketplace. Pode editar depois.
      </p>

      <div className="mt-8 space-y-5">
        <div>
          <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2 block">
            Como gosta de ser chamada
          </label>
          <input
            value={form.display_name}
            onChange={(e) => setField('display_name', e.target.value)}
            placeholder="Marina"
            className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-primary-soft-50"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted">
              Headline · 1 linha que te define
            </label>
            <span className="text-[10px] text-text-muted font-mono">
              {form.tagline.length}/{TAGLINE_LIMIT}
            </span>
          </div>
          <input
            value={form.tagline}
            onChange={(e) => setField('tagline', e.target.value.slice(0, TAGLINE_LIMIT))}
            placeholder="Hipertrofia, ciência e zero dieta maluca"
            className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-primary-soft-50"
          />
          <p className="text-[10px] text-text-muted mt-1.5">
            Aparece logo abaixo do seu nome no Marketplace. Direto e curto vence.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted">
              Bio pública · {BIO_LIMIT} caracteres
            </label>
          </div>
          <textarea
            value={form.bio}
            onChange={(e) => setField('bio', e.target.value.slice(0, BIO_LIMIT))}
            rows={4}
            placeholder="Adoro acompanhar quem leva treino a sério. Sem dietas malucas — só ciência aplicada à sua rotina. Especialista em hipertrofia e cetogênica clínica."
            className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-primary-soft-50 resize-none leading-relaxed"
          />
          <div className="flex items-center justify-between mt-1.5">
            <p className="text-[10px] text-brand-primary inline-flex items-center gap-1">
              <Sparkles size={10} /> Apex sugeriu com base no seu CV
            </p>
            <span className="text-[10px] text-text-muted font-mono">
              {form.bio.length}/{BIO_LIMIT}
            </span>
          </div>
        </div>

        <div>
          <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2 block">
            Suas especialidades · escolha {MIN_SPECIALTIES} a {MAX_SPECIALTIES}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {specialtyOptions.map((opt) => {
              const active = form.specialties.includes(opt.slug)
              const atCap = !active && form.specialties.length >= MAX_SPECIALTIES
              return (
                <button
                  key={opt.slug}
                  type="button"
                  onClick={() => toggleSpecialty(opt.slug)}
                  disabled={atCap}
                  className={
                    'inline-flex items-center gap-1.5 text-xs rounded-full px-3 py-1.5 border transition-colors ' +
                    (active
                      ? 'bg-brand-primary text-on-primary border-brand-primary'
                      : atCap
                        ? 'bg-[var(--material-control)] border-[var(--color-border)] text-text-muted opacity-40 cursor-not-allowed'
                        : 'bg-[var(--material-control)] border-[var(--color-border)] text-text-muted hover:text-text-primary')
                  }
                >
                  <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden />
                  <span className="font-medium">{opt.label}</span>
                </button>
              )
            })}
          </div>
          <p className="text-[10px] text-text-muted mt-1.5 font-mono">
            {form.specialties.length}/{MAX_SPECIALTIES} selecionadas
          </p>
        </div>
      </div>

      <div className="mt-10 flex justify-end">
        <button
          type="button"
          onClick={onNext}
          disabled={!canContinue}
          className="apex-cta-pill apex-cta-pill-primary disabled:opacity-50"
        >
          Continuar →
        </button>
      </div>
    </div>
  )
}

function LivePreview({
  form,
  specialtyOptions,
}: {
  form: ProForm
  specialtyOptions: SpecialtyOption[]
}) {
  const initials = (form.display_name || 'M').slice(0, 2).toUpperCase()
  const selectedTags = form.specialties
    .map((slug) => specialtyOptions.find((o) => o.slug === slug))
    .filter((t): t is SpecialtyOption => Boolean(t))

  return (
    <div className="relative z-10 w-full max-w-sm">
      <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-3">
        Prévia ao vivo · Marketplace
      </p>

      <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-cardLg overflow-hidden">
        {/* Hero block lime */}
        <div
          className="relative h-32 flex items-end p-5"
          style={{
            background: 'linear-gradient(135deg, var(--color-primary) 0%, rgb(var(--color-primary-rgb) / 0.6) 100%)',
          }}
        >
          <span className="absolute top-3 left-3 text-[9px] font-syne font-bold uppercase tracking-wide bg-on-primary/85 text-brand-primary rounded-full px-2 py-0.5">
            98% MATCH
          </span>
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center font-syne font-extrabold text-on-primary text-xl absolute right-5 -bottom-7 border-4 border-[var(--material-card)]"
            style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}
          >
            {initials}
          </div>
        </div>

        <div className="p-5 pt-9">
          <div className="flex items-start justify-between gap-3 mb-1">
            <div className="min-w-0">
              <p className="font-syne text-lg font-extrabold text-text-primary truncate">
                {form.display_name || 'Marina'} Silva
              </p>
              <p className="text-[11px] text-text-muted line-clamp-1">
                {form.tagline || 'Nutri clínica · 9 anos'}
              </p>
            </div>
            <p className="font-syne text-sm font-extrabold text-brand-primary">R$ 220<span className="text-[10px] text-text-muted font-medium">/mês</span></p>
          </div>

          <div className="flex items-center gap-1 text-[11px] text-text-muted mb-3">
            <span className="text-yellow-400">★</span>
            <span className="text-text-primary font-medium">4.9</span>
            <span>(177)</span>
          </div>

          {selectedTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {selectedTags.slice(0, 3).map((t) => (
                <span
                  key={t.slug}
                  className="text-[9px] uppercase tracking-wide font-bold rounded-full px-2 py-0.5 bg-brand-primary-soft-15 text-brand-primary"
                >
                  {t.label}
                </span>
              ))}
            </div>
          )}

          {form.bio && (
            <p className="text-xs text-text-muted leading-relaxed line-clamp-3 italic">
              &ldquo;{form.bio.split(/[.!?]/)[0]}&rdquo;
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
