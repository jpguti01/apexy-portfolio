"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics/events";

/**
 * Form de captura de lead em /para-profissionais.
 *
 * Multi-step (3 etapas) pra reduzir abandonment. Cada etapa pede pouco
 * info — quanto menor o atrito, maior o conversion rate.
 *
 *   Step 1: Email + Nome (minimo viavel pra capturar lead)
 *   Step 2: Especialidade + CRN/CREF/CRM (qualificacao)
 *   Step 3: WhatsApp + Instagram + Volume (perfilamento)
 *
 * Submission acontece no fim do step 3, quando o lead ja tem dados suficientes
 * para qualificacao comercial.
 */

const SPECIALTIES = [
  { key: "nutricionista", label: "Nutricionista", council: "CRN" },
  { key: "personal_trainer", label: "Personal Trainer", council: "CREF" },
  { key: "medico", label: "Médico", council: "CRM" },
  { key: "psicologo", label: "Psicólogo", council: "CRP" },
  { key: "fisioterapeuta", label: "Fisioterapeuta", council: "CREFITO" },
] as const;

type Step = 1 | 2 | 3 | "success" | "error";

export function DoctorLeadForm() {
  const [step, setStep] = useState<Step>(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [specialty, setSpecialty] = useState<string>("");
  const [councilNumber, setCouncilNumber] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [instagram, setInstagram] = useState("");
  const [currentClients, setCurrentClients] = useState<string>("");
  const [whyApexy, setWhyApexy] = useState("");

  const selectedSpecialty = SPECIALTIES.find((s) => s.key === specialty);

  async function handleSubmit() {
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const utmSource = new URLSearchParams(window.location.search).get("utm_source") ?? undefined;
      const utmMedium = new URLSearchParams(window.location.search).get("utm_medium") ?? undefined;
      const utmCampaign = new URLSearchParams(window.location.search).get("utm_campaign") ?? undefined;

      const res = await fetch("/api/leads/doctor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          specialty,
          council_number: councilNumber || undefined,
          whatsapp: whatsapp || undefined,
          instagram: instagram || undefined,
          current_clients_per_month: currentClients ? parseInt(currentClients, 10) : undefined,
          why_apexy: whyApexy || undefined,
          utm_source: utmSource,
          utm_medium: utmMedium,
          utm_campaign: utmCampaign,
          referrer_url: typeof document !== "undefined" ? document.referrer : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error ?? "Erro desconhecido");
      }

      // Disparar conversao (GA4 + Meta Pixel)
      trackEvent("doctor_lead_form_complete", {
        specialty,
        has_council: Boolean(councilNumber),
        clients_range: currentClients || "unknown",
      });

      setStep("success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar");
      setStep("error");
    } finally {
      setSubmitting(false);
    }
  }

  // SUCCESS state
  if (step === "success") {
    return (
      <div className="rounded-2xl border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-8 text-center">
        <div className="size-14 mx-auto mb-4 rounded-full bg-brand-primary inline-flex items-center justify-center text-3xl">
          ✓
        </div>
        <h3 className="font-syne text-2xl font-extrabold mb-3">Pronto, {name.split(" ")[0]}!</h3>
        <p className="text-base text-[var(--color-text)] mb-2 leading-relaxed">
          Recebemos seu interesse. Nossa equipe vai analisar seu perfil e entrar em contato em até <strong className="text-brand-primary">2 dias úteis</strong>.
        </p>
        <p className="text-sm text-[var(--color-muted)] mb-6">
          Enquanto isso, dá uma olhada no email que mandamos pro <strong>{email}</strong>.
        </p>
        <a
          href={`https://wa.me/5500000000000?text=${encodeURIComponent(
            `Oi! Sou ${name.split(" ")[0]}, acabei de me inscrever pra entrar na Apexy como ${selectedSpecialty?.label.toLowerCase()}. Posso adiantar algo?`,
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center px-5 py-2.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm hover:opacity-90 transition"
        >
          Chamar no WhatsApp →
        </a>
      </div>
    );
  }

  // ERROR state
  if (step === "error") {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">
        <h3 className="font-syne text-xl font-bold mb-2">Algo deu errado</h3>
        <p className="text-sm text-[var(--color-muted)] mb-4">{errorMsg}</p>
        <button
          onClick={() => setStep(3)}
          className="px-5 py-2.5 rounded-full border border-[var(--color-border)] hover:border-brand-primary-soft-30 text-sm"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6 md:p-8">
      {/* Progress bar */}
      <div className="flex items-center gap-2 mb-6">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              n <= step ? "bg-brand-primary" : "bg-[var(--color-border)]"
            }`}
          />
        ))}
      </div>

      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-primary mb-2">
        Passo {step} de 3
      </p>

      {step === 1 && (
        <>
          <h3 className="font-syne text-xl md:text-2xl font-extrabold mb-2 leading-tight">
            Vamos começar pelo básico
          </h3>
          <p className="text-sm text-[var(--color-muted)] mb-6 leading-relaxed">
            Sem letra miúda. Nada de venda. Só queremos saber quem você é antes de mostrar como a Apexy te ajuda.
          </p>

          <div className="space-y-4">
            <Field
              label="Nome completo"
              required
              type="text"
              value={name}
              onChange={setName}
              placeholder="João Gutierrez"
            />
            <Field
              label="Melhor email"
              required
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="joao@email.com"
            />
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={!name.trim() || !email.includes("@")}
              className="px-6 py-2.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition"
            >
              Próximo →
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h3 className="font-syne text-xl md:text-2xl font-extrabold mb-2 leading-tight">
            Qual sua especialidade?
          </h3>
          <p className="text-sm text-[var(--color-muted)] mb-6 leading-relaxed">
            Cada profissão tem critérios diferentes de verificação no marketplace.
          </p>

          <div className="space-y-3 mb-4">
            <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-muted)]">
              Especialidade
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {SPECIALTIES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setSpecialty(s.key)}
                  className={`px-4 py-3 rounded-xl border text-sm text-left transition-colors ${
                    specialty === s.key
                      ? "border-brand-primary bg-brand-primary-soft-15 text-brand-primary"
                      : "border-[var(--color-border)] hover:border-brand-primary-soft-30"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {selectedSpecialty && (
            <Field
              label={`Número do ${selectedSpecialty.council} (opcional, ajuda triagem)`}
              type="text"
              value={councilNumber}
              onChange={setCouncilNumber}
              placeholder={`${selectedSpecialty.council} 12345`}
            />
          )}

          <div className="mt-6 flex justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
            >
              ← Voltar
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              disabled={!specialty}
              className="px-6 py-2.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition"
            >
              Próximo →
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h3 className="font-syne text-xl md:text-2xl font-extrabold mb-2 leading-tight">
            Última etapa
          </h3>
          <p className="text-sm text-[var(--color-muted)] mb-6 leading-relaxed">
            Pra entender melhor seu momento e priorizar contato.
          </p>

          <div className="space-y-4">
            <Field
              label="WhatsApp (com DDD)"
              type="tel"
              value={whatsapp}
              onChange={setWhatsapp}
              placeholder="(11) 99999-9999"
            />
            <Field
              label="Instagram profissional"
              type="text"
              value={instagram}
              onChange={setInstagram}
              placeholder="@seuhandle"
            />
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-muted)] mb-2">
                Quantos pacientes você atende hoje por mês?
              </label>
              <div className="grid grid-cols-4 gap-2">
                {["1-10", "11-30", "31-60", "60+"].map((range) => {
                  const min = range.includes("+") ? 60 : parseInt(range.split("-")[0], 10);
                  return (
                    <button
                      key={range}
                      type="button"
                      onClick={() => setCurrentClients(String(min))}
                      className={`px-3 py-2 rounded-lg border text-xs transition-colors ${
                        currentClients === String(min)
                          ? "border-brand-primary bg-brand-primary-soft-15 text-brand-primary"
                          : "border-[var(--color-border)] hover:border-brand-primary-soft-30"
                      }`}
                    >
                      {range}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-muted)] mb-2">
                O que mais te interessou na Apexy? (opcional)
              </label>
              <textarea
                value={whyApexy}
                onChange={(e) => setWhyApexy(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Ex: cobrança automatizada, marketplace, treino 3D pros pacientes..."
                className="w-full px-3 py-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] focus:border-brand-primary text-sm resize-none outline-none transition-colors"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
              disabled={submitting}
            >
              ← Voltar
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm disabled:opacity-40 hover:opacity-90 transition"
            >
              {submitting ? "Enviando..." : "Enviar inscrição"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Field({
  label,
  required,
  type,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  required?: boolean;
  type: "text" | "email" | "tel";
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <label className="block text-xs font-mono uppercase tracking-wider text-[var(--color-muted)] mb-2">
        {label}
        {required && <span className="text-brand-primary ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full px-3 py-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] focus:border-brand-primary text-sm outline-none transition-colors"
      />
    </div>
  );
}
