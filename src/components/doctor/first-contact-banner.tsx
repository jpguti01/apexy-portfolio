"use client";

import { ClipboardList, Stethoscope, Sparkles } from "lucide-react";

interface Props {
  patientName: string;
  onAnamnese: () => void;
  onConsultation: () => void;
}

export function FirstContactBanner({ patientName, onAnamnese, onConsultation }: Props) {
  const firstName = patientName.split(" ")[0];

  return (
    <section
      className="relative overflow-hidden rounded-cardLg border border-brand-primary-soft-30 p-5"
      style={{
        background:
          "linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.12) 0%, rgb(var(--color-primary-rgb) / 0.02) 70%)",
      }}
      aria-label="Primeiro contato"
    >
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-syne font-bold uppercase tracking-widest text-brand-primary inline-flex items-center gap-1.5">
            <Sparkles size={11} /> Primeiro contato
          </p>
          <h2 className="font-syne text-lg font-extrabold text-text-primary mt-1.5 leading-[1.15]">
            Primeira vez com {firstName}? Comece pela anamnese.
          </h2>
          <p className="text-xs text-text-muted mt-1.5 leading-relaxed">
            Levante o histórico clínico e registre a 1ª consulta agora pra construir o plano em cima de dados reais.
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onAnamnese}
            className="inline-flex items-center gap-1.5 bg-brand-primary text-on-primary text-xs font-medium rounded-input px-3.5 py-2 active:scale-[0.98] transition-transform"
          >
            <ClipboardList size={13} /> Preencher anamnese
          </button>
          <button
            type="button"
            onClick={onConsultation}
            className="inline-flex items-center gap-1.5 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-xs font-medium rounded-input px-3.5 py-2 hover:bg-[var(--material-active)] transition-colors"
          >
            <Stethoscope size={13} /> 1ª consulta
          </button>
        </div>
      </div>
    </section>
  );
}
