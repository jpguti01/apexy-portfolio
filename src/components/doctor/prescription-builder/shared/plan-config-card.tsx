// src/components/doctor/prescription-builder/shared/plan-config-card.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { TitleTemplateChips, buildAutoTitle, buildTemplateTitle } from "./title-template-chips";
import { ValidityChips } from "./validity-chips";

interface Patient {
  id: string;
  profiles: { name: string } | { name: string }[] | null;
}

interface Props {
  kind: "nutrition" | "workout";
  patients: Patient[];
  preselectedPatientId?: string;
  titleTemplates: readonly string[];
  patientId: string;
  title: string;
  validFrom: string;
  validUntil: string | null;
  defaultDays: number;
  onChange: (next: {
    patientId: string;
    title: string;
    validFrom: string;
    validUntil: string | null;
  }) => void;
}

function getPatientName(p: Patient): string {
  const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
  return prof?.name ?? "—";
}

export function PlanConfigCard({
  kind, patients, preselectedPatientId, titleTemplates,
  patientId, title, validFrom, validUntil, defaultDays, onChange,
}: Props) {
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const lastAutoTitleRef = useRef<string>("");
  const didPreselectRef = useRef(false);
  const titleRef = useRef(title);

  // Sincroniza titleRef com title a cada render — evita stale closure no efeito abaixo.
  useEffect(() => { titleRef.current = title; });

  // Pré-seleção via query string (apenas no primeiro mount).
  useEffect(() => {
    if (didPreselectRef.current) return;
    if (preselectedPatientId && patientId === "") {
      didPreselectRef.current = true;
      onChange({ patientId: preselectedPatientId, title, validFrom, validUntil });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-default ao trocar paciente: só sobrescreve se título tiver vazio OU
  // for igual ao último auto-default (não sobrescreve edição manual).
  // Usa titleRef pra ler o valor MAIS RECENTE de title (não o capturado no closure).
  useEffect(() => {
    if (!patientId) return;
    const patient = patients.find((p) => p.id === patientId);
    const patientName = patient ? getPatientName(patient) : null;
    const next = buildAutoTitle(kind, patientName);
    if (titleRef.current === "" || titleRef.current === lastAutoTitleRef.current) {
      onChange({ patientId, title: next, validFrom, validUntil });
      lastAutoTitleRef.current = next;
      setSelectedTemplate(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  function handleTemplate(template: string) {
    const next = buildTemplateTitle(template);
    onChange({ patientId, title: next, validFrom, validUntil });
    setSelectedTemplate(template);
    lastAutoTitleRef.current = next;
  }

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] p-5 space-y-4">
      <div>
        <label className="text-xs text-text-muted block mb-1">Paciente</label>
        <select
          required
          value={patientId}
          onChange={(e) => onChange({ patientId: e.target.value, title, validFrom, validUntil })}
          className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
        >
          <option value="">Selecionar paciente…</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>{getPatientName(p)}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-xs text-text-muted block mb-1">Título do plano</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => {
            onChange({ patientId, title: e.target.value, validFrom, validUntil });
            setSelectedTemplate(null);
          }}
          placeholder={kind === "nutrition" ? "ex: Plano Low Carb — Mai/2026" : "ex: Hipertrofia A/B — Mai/2026"}
          className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-white/20"
        />
        <TitleTemplateChips templates={titleTemplates} selected={selectedTemplate} onPick={handleTemplate} />
      </div>

      <div>
        <label className="text-xs text-text-muted block mb-2">Vigência</label>
        <ValidityChips
          validFrom={validFrom}
          validUntil={validUntil}
          defaultDays={defaultDays}
          onChange={(v) => onChange({ patientId, title, ...v })}
        />
      </div>
    </div>
  );
}
