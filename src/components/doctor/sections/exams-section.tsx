"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  ExternalLink,
  FileScan,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import {
  COMMON_LAB_MARKERS,
  addMissingBaseMarkers,
  buildBaseExamCoverage,
  coerceLabExamResults,
  findMarkerDefinition,
  type ExamCoverageItem,
  type LabExamDraft,
  type LabExamFlag,
  type LabExamResult,
} from "@/lib/lab-exams/extraction";

type LabExam = Tables<"lab_exams">;

type ExamForm = {
  exam_date: string;
  lab_name: string;
  file_url: string;
  notes: string;
  results: LabExamResult[];
};

type AnalyzeResponse = {
  ok?: boolean;
  draft?: LabExamDraft;
  error?: string;
  message?: string;
};

type SaveResponse = {
  ok?: boolean;
  id?: string;
  exam?: LabExam;
  error?: string;
  details?: unknown;
};

const CONTROL_CLASS =
  "w-full rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted/60 outline-none transition-colors focus:border-brand-primary";

const BUTTON_GHOST =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-input border border-[var(--color-border)] px-3 text-xs font-semibold text-text-muted transition-colors hover:border-brand-primary-soft-30 hover:text-text-primary disabled:opacity-50";

function emptyForm(): ExamForm {
  return {
    exam_date: new Date().toISOString().split("T")[0],
    lab_name: "",
    file_url: "",
    notes: "",
    results: [],
  };
}

export function ExamsSection({
  patientId,
  doctorId: _doctorId,
  initial,
}: {
  patientId: string;
  doctorId: string;
  initial: LabExam[];
}) {
  const [items, setItems] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisText, setAnalysisText] = useState("");
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [lastDraft, setLastDraft] = useState<LabExamDraft | null>(null);
  const [form, setForm] = useState<ExamForm>(() => emptyForm());

  const coverage = useMemo(() => buildBaseExamCoverage(items), [items]);
  const staleOrMissing = coverage.filter((item) => item.status !== "ok");
  const coveredCount = coverage.filter((item) => item.status === "ok").length;
  const flaggedResults = items.reduce((sum, exam) => {
    return sum + coerceLabExamResults(exam.results).filter((result) => result.flag === "high" || result.flag === "low").length;
  }, 0);
  const latestExam = items[0] ?? null;

  function reset() {
    setForm(emptyForm());
    setAnalysisText("");
    setAnalysisError(null);
    setFormError(null);
    setSelectedFile(null);
    setLastDraft(null);
    setAdding(false);
  }

  function addResultRow(markerName = "") {
    const def = markerName ? findMarkerDefinition(markerName) : undefined;
    setForm((current) => ({
      ...current,
      results: [
        ...current.results,
        {
          name: markerName,
          value: "",
          unit: def?.defaultUnit ?? "",
          ref_range: def?.defaultRef ?? "",
          flag: null,
          source: "manual",
        },
      ],
    }));
    setAdding(true);
  }

  function addBasePending() {
    setForm((current) => ({
      ...current,
      results: addMissingBaseMarkers(current.results, coverage),
    }));
    setAdding(true);
  }

  function updateResult(idx: number, patch: Partial<LabExamResult>) {
    setForm((current) => {
      const next = [...current.results];
      const currentRow = next[idx];
      const markerDef = patch.name ? findMarkerDefinition(patch.name) : undefined;
      next[idx] = {
        ...currentRow,
        ...patch,
        unit: patch.unit ?? (currentRow.unit || markerDef?.defaultUnit || ""),
        ref_range: patch.ref_range ?? (currentRow.ref_range || markerDef?.defaultRef || ""),
      };
      return { ...current, results: next };
    });
  }

  function removeResult(idx: number) {
    setForm((current) => ({ ...current, results: current.results.filter((_, index) => index !== idx) }));
  }

  function applyDraft(draft: LabExamDraft) {
    setForm((current) => ({
      exam_date: draft.exam_date || current.exam_date,
      lab_name: draft.lab_name || current.lab_name,
      file_url: draft.file_url || current.file_url,
      notes: draft.notes || current.notes,
      results: draft.results.length > 0 ? draft.results : current.results,
    }));
    setLastDraft(draft);
    setAdding(true);
  }

  async function analyze(useDemo = false) {
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const response = selectedFile
        ? await analyzeMultipart(useDemo)
        : await fetch("/api/lab-exams/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              patient_id: patientId,
              file_url: form.file_url || null,
              raw_text: analysisText || null,
              demo: useDemo,
            }),
          });
      const payload = (await response.json().catch(() => null)) as AnalyzeResponse | null;

      if (!response.ok || !payload?.draft) {
        setAnalysisError(payload?.message ?? payload?.error ?? "Não foi possível analisar o exame.");
        return;
      }

      applyDraft(payload.draft);
    } finally {
      setAnalyzing(false);
    }
  }

  async function analyzeMultipart(useDemo: boolean) {
    const body = new FormData();
    body.set("patient_id", patientId);
    body.set("file_url", form.file_url);
    body.set("raw_text", analysisText);
    body.set("demo", String(useDemo));
    if (selectedFile) body.set("file", selectedFile);
    return fetch("/api/lab-exams/analyze", { method: "POST", body });
  }

  function save() {
    setFormError(null);
    const results = form.results
      .map((row) => ({
        ...row,
        name: row.name.trim(),
        value: row.value.trim(),
        unit: row.unit.trim(),
        ref_range: row.ref_range.trim(),
      }))
      .filter((row) => row.name);

    if (!results.length) {
      setFormError("Adicione pelo menos um marcador ou use a importação inteligente.");
      return;
    }

    startTransition(async () => {
      const response = await fetch("/api/lab-exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: patientId,
          exam_date: form.exam_date,
          lab_name: form.lab_name || null,
          file_url: form.file_url || null,
          notes: form.notes || null,
          status: "completed",
          results,
        }),
      });
      const payload = (await response.json().catch(() => null)) as SaveResponse | null;

      if (!response.ok || !payload?.exam) {
        setFormError(payload?.error ?? "Não foi possível salvar o exame.");
        return;
      }

      setItems((current) => [payload.exam!, ...current]);
      reset();
    });
  }

  async function remove(id: string) {
    if (!confirm("Remover exame?")) return;
    const supabase = createClient();
    setItems((current) => current.filter((exam) => exam.id !== id));
    await supabase.from("lab_exams").delete().eq("id", id);
  }

  return (
    <div data-design="2.0" className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-3">
        <SummaryCard
          icon={ShieldCheck}
          eyebrow="Radar de rotina"
          value={`${coveredCount}/${coverage.length}`}
          label="marcadores cobertos"
          tone="green"
        />
        <SummaryCard
          icon={AlertTriangle}
          eyebrow="Atenção"
          value={String(flaggedResults)}
          label="marcadores fora da faixa"
          tone="orange"
        />
        <SummaryCard
          icon={ClipboardCheck}
          eyebrow="Último laudo"
          value={latestExam ? formatDate(latestExam.exam_date) : "Pendente"}
          label={latestExam?.lab_name ?? "Sem exame salvo"}
          tone="neutral"
        />
      </div>

      <section className="overflow-hidden rounded-card border border-brand-primary-soft-30 bg-surface">
        <div className="grid gap-0 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="border-b border-[var(--color-hairline)] p-5 xl:border-b-0 xl:border-r">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-primary">
                  <FileScan size={14} />
                  Painel base recomendado
                </p>
                <h3 className="mt-2 text-xl font-semibold text-text-primary">Exames sem preenchimento manual cansativo.</h3>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                  A Apex mostra marcadores de rotina, aponta pendências e deixa a IA preencher o rascunho. A decisão continua na mão do especialista.
                </p>
              </div>
              <button
                type="button"
                onClick={addBasePending}
                className="hidden min-h-10 shrink-0 items-center gap-2 rounded-input bg-brand-primary px-3 text-xs font-bold text-on-primary lg:inline-flex"
              >
                <Plus size={14} />
                Adicionar pendentes
              </button>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {coverage.slice(0, 8).map((item) => (
                <CoverageRow key={item.name} item={item} />
              ))}
            </div>
            {staleOrMissing.length > 0 && (
              <button
                type="button"
                onClick={addBasePending}
                className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-input bg-brand-primary px-3 text-xs font-bold text-on-primary lg:hidden"
              >
                <Plus size={14} />
                Adicionar marcadores pendentes
              </button>
            )}
          </div>

          <div className="p-5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-primary">
              <Bot size={14} />
              Apex IA OCR
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-[0.9fr_1.1fr]">
              <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-brand-primary-soft-30 bg-brand-primary-soft-10 px-4 py-5 text-center transition-colors hover:bg-brand-primary-soft-20">
                <UploadCloud size={22} className="text-brand-primary" />
                <span className="text-sm font-semibold text-text-primary">
                  {selectedFile ? selectedFile.name : "Enviar foto do exame"}
                </span>
                <span className="text-xs text-text-muted">JPG, PNG ou WEBP até 8MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                />
              </label>
              <Field label="Texto colado do PDF ou OCR externo">
                <textarea
                  rows={4}
                  value={analysisText}
                  onChange={(event) => setAnalysisText(event.target.value)}
                  className={`${CONTROL_CLASS} min-h-28 resize-none`}
                  placeholder="Cole aqui o texto do laudo para a Apex extrair os marcadores."
                />
              </Field>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <Field label="URL do arquivo salvo">
                <input
                  value={form.file_url}
                  onChange={(event) => setForm({ ...form, file_url: event.target.value })}
                  className={CONTROL_CLASS}
                  placeholder="https://..."
                />
              </Field>
              <button
                type="button"
                onClick={() => analyze(false)}
                disabled={analyzing}
                className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-input bg-brand-primary px-4 text-xs font-bold text-on-primary disabled:opacity-60"
              >
                {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                Analisar e preencher
              </button>
              <button
                type="button"
                onClick={() => analyze(true)}
                disabled={analyzing}
                className={`${BUTTON_GHOST} mt-5`}
              >
                Demo IA
              </button>
            </div>
            {analysisError && (
              <p className="mt-3 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {analysisError}
              </p>
            )}
            {lastDraft && (
              <div className="mt-3 rounded-input border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-3 py-2">
                <p className="text-xs font-semibold text-text-primary">
                  Rascunho preenchido por {lastDraft.source === "demo" ? "demo IA" : "Apex IA"} com {Math.round(lastDraft.confidence * 100)}% de confiança.
                </p>
                {lastDraft.warnings.length > 0 && (
                  <p className="mt-1 text-xs text-text-muted">{lastDraft.warnings[0]}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
        {!adding ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-primary">Novo exame</p>
              <h3 className="mt-1 text-lg font-semibold text-text-primary">Cadastre manualmente ou use a Apex IA acima.</h3>
            </div>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-input bg-brand-primary px-4 text-xs font-bold text-on-primary"
            >
              <Plus size={14} />
              Adicionar manualmente
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Data">
                <input
                  type="date"
                  value={form.exam_date}
                  onChange={(event) => setForm({ ...form, exam_date: event.target.value })}
                  className={CONTROL_CLASS}
                />
              </Field>
              <Field label="Laboratório">
                <input
                  value={form.lab_name}
                  onChange={(event) => setForm({ ...form, lab_name: event.target.value })}
                  className={CONTROL_CLASS}
                  placeholder="Ex: Fleury, Sabin, DASA"
                />
              </Field>
            </div>

            <Field label="Observações clínicas e texto do laudo">
              <textarea
                rows={3}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                className={`${CONTROL_CLASS} resize-none`}
                placeholder="Observações do médico, material coletado, jejum, ressalvas e próximos passos."
              />
            </Field>

            <div>
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-brand-primary">Resultados ({form.results.length})</p>
                  <p className="mt-1 text-xs text-text-muted">Use os marcadores sugeridos ou registre qualquer item do laudo.</p>
                </div>
                <button type="button" onClick={() => addResultRow()} className={BUTTON_GHOST}>
                  <Plus size={14} />
                  Adicionar marcador
                </button>
              </div>

              <div className="mb-3 flex flex-wrap gap-2">
                {COMMON_LAB_MARKERS.slice(0, 10).map((marker) => (
                  <button
                    key={marker}
                    type="button"
                    onClick={() => addResultRow(marker)}
                    className="rounded-full border border-[var(--color-border)] px-3 py-1.5 text-[11px] font-semibold text-text-muted transition-colors hover:border-brand-primary-soft-30 hover:text-brand-primary"
                  >
                    {marker}
                  </button>
                ))}
              </div>

              {form.results.length === 0 ? (
                <div className="rounded-input border border-dashed border-[var(--color-border)] p-5 text-center">
                  <p className="text-sm font-medium text-text-primary">Nenhum marcador no rascunho.</p>
                  <p className="mt-1 text-xs text-text-muted">Analise uma imagem, cole o texto do PDF ou adicione manualmente.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {form.results.map((row, index) => (
                    <ResultEditor
                      key={`${row.name}-${index}`}
                      row={row}
                      index={index}
                      onUpdate={updateResult}
                      onRemove={removeResult}
                    />
                  ))}
                </div>
              )}
            </div>

            {formError && (
              <p className="rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {formError}
              </p>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={reset} className={BUTTON_GHOST}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={save}
                disabled={isPending}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-input bg-brand-primary px-4 text-xs font-bold text-on-primary disabled:opacity-60"
              >
                {isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                {isPending ? "Salvando..." : "Salvar exame"}
              </button>
            </div>
          </div>
        )}
      </section>

      {items.length === 0 ? (
        <div className="rounded-card border border-[var(--color-border)] bg-surface p-8 text-center">
          <p className="text-sm font-medium text-text-primary">Nenhum exame cadastrado.</p>
          <p className="mt-1 text-xs text-text-muted">Use a demo IA para validar o fluxo da conta demonstrativa.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((exam) => (
            <ExamCard key={exam.id} exam={exam} onRemove={remove} />
          ))}
        </div>
      )}

      <p className="text-xs leading-relaxed text-text-muted">
        Nota clínica: a Apex organiza exames para triagem nutricional e acompanhamento. Ela não substitui diagnóstico médico, nem cria pedido universal obrigatório para todo paciente.
      </p>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  eyebrow,
  value,
  label,
  tone,
}: {
  icon: typeof ShieldCheck;
  eyebrow: string;
  value: string;
  label: string;
  tone: "green" | "orange" | "neutral";
}) {
  const toneClass =
    tone === "green"
      ? "border-brand-primary-soft-30 bg-brand-primary-soft-10 text-brand-primary"
      : tone === "orange"
        ? "border-brand-orange/30 bg-brand-orange/10 text-brand-orange"
        : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted";

  return (
    <div className="rounded-card border border-[var(--color-border)] bg-surface p-4">
      <div className={`inline-flex h-10 w-10 items-center justify-center rounded-input border ${toneClass}`}>
        <Icon size={18} />
      </div>
      <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-text-muted">{eyebrow}</p>
      <p className="mt-1 text-2xl font-black text-text-primary">{value}</p>
      <p className="text-xs text-text-muted">{label}</p>
    </div>
  );
}

function CoverageRow({ item }: { item: ExamCoverageItem }) {
  const Icon = item.status === "ok" ? CheckCircle2 : item.status === "late" ? AlertTriangle : Circle;
  const statusLabel = item.status === "ok" ? "em dia" : item.status === "late" ? "desatualizado" : "pendente";
  const tone =
    item.status === "ok"
      ? "border-brand-primary-soft-30 bg-brand-primary-soft-10 text-brand-primary"
      : item.status === "late"
        ? "border-brand-orange/30 bg-brand-orange/10 text-brand-orange"
        : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted";

  return (
    <div className={`rounded-input border px-3 py-2 ${tone}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-text-primary">
          <Icon size={13} className={item.status === "missing" ? "text-text-muted" : ""} />
          {item.name}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest">{statusLabel}</span>
      </div>
      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-text-muted">{item.lastValue ?? item.why}</p>
    </div>
  );
}

function ResultEditor({
  row,
  index,
  onUpdate,
  onRemove,
}: {
  row: LabExamResult;
  index: number;
  onUpdate: (index: number, patch: Partial<LabExamResult>) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="grid gap-2 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] p-2 md:grid-cols-[1.3fr_0.6fr_0.55fr_0.85fr_0.55fr_auto]">
      <input
        value={row.name}
        onChange={(event) => onUpdate(index, { name: event.target.value })}
        placeholder="Marcador"
        className={`${CONTROL_CLASS} bg-background text-xs`}
      />
      <input
        value={row.value}
        onChange={(event) => onUpdate(index, { value: event.target.value })}
        placeholder="Valor"
        className={`${CONTROL_CLASS} bg-background text-xs`}
      />
      <input
        value={row.unit}
        onChange={(event) => onUpdate(index, { unit: event.target.value })}
        placeholder="Unid."
        className={`${CONTROL_CLASS} bg-background text-xs`}
      />
      <input
        value={row.ref_range}
        onChange={(event) => onUpdate(index, { ref_range: event.target.value })}
        placeholder="Referência"
        className={`${CONTROL_CLASS} bg-background text-xs`}
      />
      <select
        value={row.flag ?? ""}
        onChange={(event) => onUpdate(index, { flag: (event.target.value || null) as LabExamFlag | null })}
        className={`${CONTROL_CLASS} appearance-none bg-background text-xs`}
        aria-label="Status do marcador"
      >
        <option value="">sem flag</option>
        <option value="ok">ok</option>
        <option value="low">baixo</option>
        <option value="high">alto</option>
      </select>
      <button
        type="button"
        onClick={() => onRemove(index)}
        className="inline-flex min-h-10 items-center justify-center rounded-input border border-[var(--color-border)] px-3 text-text-muted transition-colors hover:border-danger/40 hover:text-danger"
        aria-label="Remover marcador"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function ExamCard({ exam, onRemove }: { exam: LabExam; onRemove: (id: string) => void }) {
  const results = coerceLabExamResults(exam.results);
  const flagged = results.filter((row) => row.flag === "high" || row.flag === "low").length;

  return (
    <article className="rounded-card border border-[var(--color-border)] bg-surface p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-text-primary">{formatDate(exam.exam_date)}</p>
            {flagged > 0 && (
              <span className="rounded-full border border-brand-orange/30 bg-brand-orange/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-brand-orange">
                {flagged} atenção
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-text-muted">{exam.lab_name || "Laboratório não informado"}</p>
        </div>
        <div className="flex items-center gap-2">
          {exam.file_url && (
            <a
              href={exam.file_url}
              target="_blank"
              rel="noreferrer"
              className={BUTTON_GHOST}
            >
              <ExternalLink size={13} />
              Ver arquivo
            </a>
          )}
          <button
            type="button"
            onClick={() => onRemove(exam.id)}
            className="inline-flex min-h-10 items-center justify-center rounded-input border border-[var(--color-border)] px-3 text-text-muted transition-colors hover:border-danger/40 hover:text-danger"
            aria-label="Remover exame"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-text-muted">
                <th className="py-2 text-left text-[10px] font-normal uppercase tracking-widest">Marcador</th>
                <th className="py-2 text-right text-[10px] font-normal uppercase tracking-widest">Valor</th>
                <th className="py-2 text-right text-[10px] font-normal uppercase tracking-widest">Ref.</th>
                <th className="py-2 text-right text-[10px] font-normal uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row, index) => (
                <tr key={`${row.name}-${index}`} className="border-b border-white/[0.03] last:border-0">
                  <td className="py-2 text-text-primary">{row.name}</td>
                  <td className="py-2 text-right font-semibold text-text-primary">
                    {[row.value, row.unit].filter(Boolean).join(" ") || "-"}
                  </td>
                  <td className="py-2 text-right text-text-muted">{row.ref_range || "-"}</td>
                  <td className="py-2 text-right">
                    <FlagBadge flag={row.flag ?? null} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {exam.notes && (
        <div className="mt-4 border-t border-[var(--color-hairline)] pt-3">
          <p className="mb-1 text-[10px] uppercase tracking-widest text-text-muted">Observações</p>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-text-muted">{exam.notes}</p>
        </div>
      )}
    </article>
  );
}

function FlagBadge({ flag }: { flag: LabExamFlag | null }) {
  if (flag === "high") {
    return <span className="rounded-full bg-brand-orange/10 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-brand-orange">alto</span>;
  }
  if (flag === "low") {
    return <span className="rounded-full bg-danger/10 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-danger">baixo</span>;
  }
  if (flag === "ok") {
    return <span className="rounded-full bg-brand-primary-soft-10 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-brand-primary">ok</span>;
  }
  return <span className="text-[10px] uppercase tracking-widest text-text-muted">sem flag</span>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-widest text-text-muted">{label}</span>
      {children}
    </label>
  );
}

function formatDate(value: string): string {
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
