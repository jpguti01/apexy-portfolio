"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ExternalLink, FileCheck, FileText, Plus, ShieldCheck, Stethoscope, type LucideIcon } from "lucide-react";

export type MedicalEncounterSummary = {
  id: string;
  status: string;
  signedAt: string | null;
  signatureHash: string | null;
  signatureVersion: string | null;
  professionalName: string | null;
};

export type MedicalDocumentSummary = {
  id: string;
  title: string;
  kind: string;
  source: string | null;
  fileUrl: string | null;
  storagePath: string | null;
  mimeType: string | null;
  createdAt: string;
  encounterId: string | null;
};

export type MedicalAuditSummary = {
  id: string;
  eventType: string;
  createdAt: string;
  encounterId: string | null;
  actorProfileId: string | null;
  subtype: string | null;
  title: string | null;
};

type Props = {
  patientId: string;
  encounters: MedicalEncounterSummary[];
  documents: MedicalDocumentSummary[];
  audit: MedicalAuditSummary[];
};

type DocumentKind = MedicalDocumentSummary["kind"];

const DOCUMENT_KIND_OPTIONS: Array<{ value: DocumentKind; label: string }> = [
  { value: "lab_report", label: "Exame laboratorial" },
  { value: "prescription", label: "Prescricao" },
  { value: "image", label: "Imagem" },
  { value: "signed_summary", label: "Resumo assinado" },
  { value: "external_record", label: "Registro externo" },
  { value: "other", label: "Outro" },
];

function fmtDate(value: string | null): string {
  if (!value) return "Sem data";
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shortHash(value: string | null): string {
  if (!value) return "Sem hash";
  return `${value.slice(0, 10)}...${value.slice(-8)}`;
}

function statusLabel(status: string): string {
  if (status === "signed") return "Assinado";
  if (status === "voided") return "Anulado";
  return "Rascunho";
}

function auditLabel(item: MedicalAuditSummary): string {
  if (item.subtype === "document_uploaded") return "Documento anexado";
  if (item.eventType === "signed") return "Pacote clinico assinado";
  if (item.eventType === "exported") return "Documento exportado";
  if (item.eventType === "viewed") return "Prontuario visualizado";
  if (item.eventType === "voided") return "Pacote anulado";
  return "Evento preparado";
}

export function MedicalRecordSection({ patientId, encounters, documents, audit }: Props) {
  const [documentItems, setDocumentItems] = useState(documents);
  const [auditItems, setAuditItems] = useState(audit);
  const [addingDocument, setAddingDocument] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    kind: "lab_report" as DocumentKind,
    title: "",
    fileUrl: "",
    mimeType: "",
  });
  const signedCount = encounters.filter((item) => item.status === "signed").length;
  const latestSigned = encounters.find((item) => item.status === "signed") ?? null;

  function resetDocumentForm() {
    setForm({ kind: "lab_report", title: "", fileUrl: "", mimeType: "" });
    setFormError(null);
    setAddingDocument(false);
  }

  function submitDocument() {
    setFormError(null);
    startTransition(async () => {
      const response = await fetch("/api/medical/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          kind: form.kind,
          title: form.title,
          fileUrl: form.fileUrl || null,
          mimeType: form.mimeType || null,
        }),
      });
      const payload = await response.json().catch(() => null) as {
        document?: {
          id: string;
          title: string;
          kind: string;
          source: string | null;
          file_url: string | null;
          storage_path: string | null;
          mime_type: string | null;
          created_at: string;
          encounter_id: string | null;
        };
        error?: string;
      } | null;

      if (!response.ok || !payload?.document) {
        setFormError(payload?.error ?? "Nao foi possivel anexar o documento.");
        return;
      }

      const created = payload.document;
      setDocumentItems((current) => [{
        id: created.id,
        title: created.title,
        kind: created.kind,
        source: created.source,
        fileUrl: created.file_url,
        storagePath: created.storage_path,
        mimeType: created.mime_type,
        createdAt: created.created_at,
        encounterId: created.encounter_id,
      }, ...current]);
      setAuditItems((current) => [{
        id: `local-${created.id}`,
        eventType: "prepared",
        createdAt: created.created_at,
        encounterId: created.encounter_id,
        actorProfileId: null,
        subtype: "document_uploaded",
        title: created.title,
      }, ...current]);
      resetDocumentForm();
    });
  }

  return (
    <div data-design="2.0" className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <SummaryCard icon={ShieldCheck} label="Pacotes assinados" value={String(signedCount)} />
        <SummaryCard icon={FileText} label="Documentos clinicos" value={String(documentItems.length)} />
        <SummaryCard icon={FileCheck} label="Ultima assinatura" value={latestSigned ? fmtDate(latestSigned.signedAt) : "Pendente"} compact />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.9fr]">
        <section className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
          <div className="p-5 border-b border-[var(--color-hairline)] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-brand-primary">Prontuario medico</p>
              <h3 className="text-lg font-semibold text-text-primary mt-1">Linha clinica assinada</h3>
            </div>
            <Link
              href={`/medico?patient=${patientId}`}
              className="inline-flex items-center gap-2 rounded-input border border-brand-primary-soft-30 px-3 py-2 text-xs font-semibold text-brand-primary hover:bg-brand-primary-soft-10"
            >
              <Stethoscope size={14} />
              Abrir area medica
            </Link>
          </div>

          {encounters.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-text-primary">Nenhum pacote clinico assinado ainda.</p>
              <p className="text-xs text-text-muted mt-2 max-w-xl mx-auto">
                Quando o medico revisar consentimento, SOAP, riscos e conduta, a assinatura cria um hash permanente para auditoria.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-hairline)]">
              {encounters.map((item) => (
                <article key={item.id} className="p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-brand-primary">
                        {statusLabel(item.status)}
                      </span>
                      <span className="text-[10px] uppercase tracking-widest text-text-muted">
                        v{item.signatureVersion ?? 1}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-text-primary mt-2">{fmtDate(item.signedAt)}</p>
                    <p className="text-xs text-text-muted mt-1">
                      {item.professionalName ? `Assinado por ${item.professionalName}` : "Profissional registrado na auditoria"}
                    </p>
                  </div>
                  <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-right">
                    <p className="text-[9px] uppercase tracking-widest text-text-muted">Hash</p>
                    <p className="text-xs font-mono text-text-primary">{shortHash(item.signatureHash)}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
          <div className="p-5 border-b border-[var(--color-hairline)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-brand-primary">Arquivos</p>
                <h3 className="text-lg font-semibold text-text-primary mt-1">Documentos vinculados</h3>
              </div>
              <button
                type="button"
                onClick={() => setAddingDocument(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-input border border-brand-primary-soft-30 text-brand-primary hover:bg-brand-primary-soft-10"
                aria-label="Anexar documento"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          {addingDocument && (
            <div className="border-b border-[var(--color-hairline)] p-4">
              <div className="grid gap-3">
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-widest text-text-muted">Tipo</span>
                  <select
                    value={form.kind}
                    onChange={(event) => setForm((current) => ({ ...current, kind: event.target.value }))}
                    className="w-full rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2 text-sm text-text-primary outline-none"
                  >
                    {DOCUMENT_KIND_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-widest text-text-muted">Titulo</span>
                  <input
                    value={form.title}
                    onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                    className="w-full rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2 text-sm text-text-primary outline-none"
                    placeholder="Ex.: Hemograma completo - julho"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-widest text-text-muted">URL segura do arquivo</span>
                  <input
                    value={form.fileUrl}
                    onChange={(event) => setForm((current) => ({ ...current, fileUrl: event.target.value }))}
                    className="w-full rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2 text-sm text-text-primary outline-none"
                    placeholder="https://..."
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-widest text-text-muted">MIME opcional</span>
                  <input
                    value={form.mimeType}
                    onChange={(event) => setForm((current) => ({ ...current, mimeType: event.target.value }))}
                    className="w-full rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2 text-sm text-text-primary outline-none"
                    placeholder="application/pdf"
                  />
                </label>
                {formError && <p className="text-xs text-danger">{formError}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={resetDocumentForm} className="rounded-input border border-[var(--color-border)] py-2 text-xs text-text-muted">
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={submitDocument}
                    disabled={isPending || !form.title.trim() || !form.fileUrl.trim()}
                    className="rounded-input bg-brand-primary py-2 text-xs font-semibold text-on-primary disabled:opacity-50"
                  >
                    {isPending ? "Salvando..." : "Anexar"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {documentItems.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-text-muted">Nenhum documento medico anexado.</p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-hairline)]">
              {documentItems.map((doc) => (
                <article key={doc.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary truncate">{doc.title}</p>
                      <p className="text-xs text-text-muted mt-1">
                        {doc.kind} {doc.source ? `- ${doc.source}` : ""} - {fmtDate(doc.createdAt)}
                      </p>
                    </div>
                    {doc.fileUrl ? (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-input border border-[var(--color-border)] text-text-muted hover:text-brand-primary"
                        aria-label="Abrir documento"
                      >
                        <ExternalLink size={14} />
                      </a>
                    ) : (
                      <span className="rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] text-text-muted">
                        Armazenado
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
        <div className="p-5 border-b border-[var(--color-hairline)]">
          <p className="text-xs uppercase tracking-widest text-brand-primary">Auditoria</p>
          <h3 className="text-lg font-semibold text-text-primary mt-1">Trilha do prontuario</h3>
        </div>
        {auditItems.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-text-muted">Nenhum evento de auditoria registrado ainda.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-hairline)]">
            {auditItems.slice(0, 12).map((item) => (
              <article key={item.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-text-primary">{auditLabel(item)}</p>
                  <p className="mt-1 text-xs text-text-muted">
                    {item.title ? `${item.title} - ` : ""}{fmtDate(item.createdAt)}
                  </p>
                </div>
                <span className="w-fit rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] uppercase tracking-widest text-text-muted">
                  {item.eventType}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  compact = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  compact?: boolean;
}) {
  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-primary-soft-30 bg-brand-primary-soft-10 text-brand-primary">
          <Icon size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-[9px] uppercase tracking-widest text-text-muted">{label}</p>
          <p className={`${compact ? "text-sm" : "text-xl"} font-bold text-text-primary mt-1 truncate`}>{value}</p>
        </div>
      </div>
    </div>
  );
}
