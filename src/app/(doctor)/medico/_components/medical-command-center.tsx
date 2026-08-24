"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronRight,
  ClipboardCheck,
  Copy,
  FileJson,
  FileText,
  HeartPulse,
  Layers3,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import type { MedicalCohortSummary, MedicalSafetyAlert, MedicalWorkspace, SafetySeverity } from "@/lib/medical/workspace";
import { cn } from "@/lib/utils";

type MedicalCommandCenterProps = {
  workspaces: MedicalWorkspace[];
  cohort: MedicalCohortSummary;
};

const TABS = ["encounter", "timeline", "safety", "carePlan", "interoperability", "outcomes"] as const;
type Tab = (typeof TABS)[number];
type SoapSection = "subjective" | "objective" | "assessment" | "plan";

const SOAP_SECTIONS: SoapSection[] = ["subjective", "objective", "assessment", "plan"];
const SIGN_ERROR_KEYS = new Set([
  "invalid_password",
  "medical_specialty_required",
  "patient_not_found",
  "invalid_body",
  "sign_failed",
]);

type SignResult = {
  id: string;
  signedAt: string;
  signatureHash: string;
};

const severityOrder: Record<SafetySeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function severityClass(severity: SafetySeverity) {
  if (severity === "critical" || severity === "high") {
    return "border-danger/35 bg-danger/10 text-danger";
  }
  if (severity === "medium") {
    return "border-amber-400/35 bg-amber-400/10 text-amber-300";
  }
  return "border-brand-primary/30 bg-brand-primary-soft-10 text-brand-primary";
}

function formatDate(value: string | null, locale: string) {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function uniqueAlerts(workspace: MedicalWorkspace) {
  return [...workspace.alerts].sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
}

export function MedicalCommandCenter({ workspaces, cohort }: MedicalCommandCenterProps) {
  const t = useTranslations("medical");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("encounter");
  const [selectedId, setSelectedId] = useState(workspaces[0]?.patient.id ?? "");
  const [freeNote, setFreeNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);
  const [signaturePassword, setSignaturePassword] = useState("");
  const [signing, setSigning] = useState(false);
  const [signResult, setSignResult] = useState<SignResult | null>(null);
  const [signError, setSignError] = useState<string | null>(null);
  const [consent, setConsent] = useState({ consent: false, minimum: false });
  const [reviewed, setReviewed] = useState<Record<SoapSection, boolean>>({
    subjective: false,
    objective: false,
    assessment: false,
    plan: false,
  });

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return workspaces;
    return workspaces.filter((workspace) => {
      const haystack = `${workspace.patient.name} ${workspace.patient.goal ?? ""}`.toLowerCase();
      return haystack.includes(normalized);
    });
  }, [query, workspaces]);

  const selected = workspaces.find((workspace) => workspace.patient.id === selectedId) ?? workspaces[0] ?? null;

  const soap = useMemo(() => {
    if (!selected) {
      return {
        subjective: [],
        objective: [],
        assessment: [],
        plan: [],
      } satisfies Record<SoapSection, string[]>;
    }

    const patientNotes = selected.soap.subjective.filter((item) =>
      !item.startsWith("Goal:") && !item.startsWith("Sleep history:"),
    );

    return {
      subjective: [
        selected.patient.goal ? t("soap.generated.goal", { goal: selected.patient.goal }) : t("soap.generated.no_goal"),
        ...patientNotes,
        freeNote.trim() ? t("soap.generated.free_note", { note: freeNote.trim() }) : t("soap.generated.no_free_note"),
      ],
      objective: [
        selected.latestWeightKg != null
          ? t("soap.generated.weight", { value: selected.latestWeightKg })
          : t("soap.generated.no_weight"),
        selected.patient.heightCm != null
          ? t("soap.generated.height", { value: selected.patient.heightCm })
          : t("soap.generated.no_height"),
        selected.latestExamDate
          ? t("soap.generated.latest_exam", {
              date: formatDate(selected.latestExamDate, locale),
              count: selected.latestLabResults.length,
            })
          : t("soap.generated.no_exam"),
      ],
      assessment: [
        selected.alerts.length > 0
          ? t("soap.generated.alerts", { count: selected.alerts.length })
          : t("soap.generated.no_alerts"),
        selected.dataCompleteness < 80
          ? t("soap.generated.completeness_low", { value: selected.dataCompleteness })
          : t("soap.generated.completeness_ok", { value: selected.dataCompleteness }),
      ],
      plan: [
        t("soap.generated.plan_reconcile"),
        t("soap.generated.plan_alerts"),
        t("soap.generated.plan_care"),
        t("soap.generated.plan_summary"),
      ],
    };
  }, [freeNote, locale, selected, t]);

  const allReviewed = SOAP_SECTIONS.every((section) => reviewed[section]);
  const readyToSign = consent.consent && consent.minimum && allReviewed && Boolean(selected);

  const fhirPreview = useMemo(() => {
    if (!selected) return null;
    return {
      resourceType: "CarePlan",
      status: "draft",
      intent: "plan",
      subject: selected.carePlan.subject,
      title: t("fhir.title", { name: selected.patient.name }),
      created: selected.carePlan.created,
      goal: [
        selected.patient.goal ?? t("carePlan.goals.no_goal"),
        t("carePlan.goals.provenance"),
        t("carePlan.goals.scope"),
      ],
      activity: selected.carePlan.tasks.map((task) => ({
        id: task.id,
        status: task.status,
        owner: t(`carePlan.owners.${task.owner}`),
        due: task.due,
      })),
      provenance: {
        generatedBy: "Apexy",
        reviewRequired: true,
        ruleVersion: selected.alerts[0]?.ruleVersion ?? "medical-v1.0.0",
      },
    };
  }, [selected, t]);

  async function copyClinicalPacket() {
    if (!selected || !fhirPreview) return;
    const payload = {
      patient: selected.patient,
      consent,
      soap,
      alerts: selected.alerts,
      carePlan: fhirPreview,
    };
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function signClinicalPacket() {
    if (!selected || !fhirPreview || !readyToSign || signing) return;
    setSigning(true);
    setSignError(null);
    setSignResult(null);

    try {
      const response = await fetch("/api/medical/encounters/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selected.patient.id,
          currentPassword: signaturePassword,
          freeNote,
          consent,
          reviewedSections: SOAP_SECTIONS.filter((section) => reviewed[section]),
          soap,
          alerts: selected.alerts,
          carePlan: fhirPreview,
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string; encounter?: SignResult } | null;
      if (!response.ok || !payload?.encounter) {
        const key = payload?.error && SIGN_ERROR_KEYS.has(payload.error) ? payload.error : "sign_failed";
        setSignError(t(`signoff.errors.${key}`));
        return;
      }
      setSignResult(payload.encounter);
      setSignaturePassword("");
      setReady(true);
    } catch {
      setSignError(t("signoff.errors.sign_failed"));
    } finally {
      setSigning(false);
    }
  }

  if (workspaces.length === 0) {
    return (
      <section className="rounded-card border border-[var(--color-border)] bg-surface p-8 text-center">
        <Stethoscope className="mx-auto mb-4 text-brand-primary" size={30} />
        <h2 className="font-syne text-xl font-bold text-text-primary">{t("empty.title")}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-text-muted">{t("empty.body")}</p>
        <Link
          href="/pacientes"
          className="mt-5 inline-flex items-center gap-2 rounded-input bg-brand-primary px-4 py-2 text-sm font-semibold text-on-primary"
        >
          <Users size={15} />
          {t("empty.cta")}
        </Link>
      </section>
    );
  }

  if (!selected) return null;

  const alerts = uniqueAlerts(selected);

  return (
    <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <section className="rounded-card border border-[var(--color-border)] bg-surface p-4">
          <div className="flex items-center gap-2 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
            <Search size={14} className="text-text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("patients.search")}
              className="w-full bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
            />
          </div>

          <div className="mt-4 space-y-2">
            {filtered.map((workspace) => {
              const active = workspace.patient.id === selected.patient.id;
              return (
                <button
                  key={workspace.patient.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(workspace.patient.id);
                    setReady(false);
                    setSignaturePassword("");
                    setSignResult(null);
                    setSignError(null);
                    setReviewed({ subjective: false, objective: false, assessment: false, plan: false });
                  }}
                  className={cn(
                    "w-full rounded-input border px-3 py-3 text-left transition-colors",
                    active
                      ? "border-brand-primary bg-brand-primary-soft-10"
                      : "border-[var(--color-border)] bg-[var(--material-card)] hover:border-[var(--color-border-mid)]",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text-primary">{workspace.patient.name}</p>
                      <p className="mt-0.5 truncate text-xs text-text-muted">{workspace.patient.goal ?? t("patients.no_goal")}</p>
                    </div>
                    <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase", severityClass(workspace.riskLevel))}>
                      {t(`severity.${workspace.riskLevel}`)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-text-muted">
                    <span>{t("patients.completeness", { value: workspace.dataCompleteness })}</span>
                    <span>{t("patients.alerts", { count: workspace.alerts.length })}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-card border border-[var(--color-border)] bg-surface p-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{t("cohort.title")}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Metric label={t("cohort.patients")} value={cohort.patientCount} />
            <Metric label={t("cohort.high_risk")} value={cohort.highRiskCount} />
            <Metric label={t("cohort.completeness")} value={`${cohort.avgCompleteness}%`} />
            <Metric label={t("cohort.reconciliation")} value={cohort.missingReconciliationCount} />
          </div>
        </section>
      </aside>

      <main className="min-w-0 space-y-5">
        <section className="rounded-card border border-[var(--color-border)] bg-surface p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-9 place-items-center rounded-input bg-brand-primary-soft-15 text-brand-primary">
                  <HeartPulse size={18} />
                </span>
                <div>
                  <h2 className="font-syne text-xl font-bold text-text-primary">{selected.patient.name}</h2>
                  <p className="text-sm text-text-muted">
                    {[
                      selected.patient.age != null ? t("patient_meta.age", { value: selected.patient.age }) : null,
                      selected.patient.sex ? t("patient_meta.sex", { value: localizedSex(t, selected.patient.sex) }) : null,
                      selected.lastActivityDate ? t("patient_meta.last_activity", { date: formatDate(selected.lastActivityDate, locale) }) : null,
                    ].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyClinicalPacket}
                className="inline-flex items-center gap-2 rounded-input border border-[var(--color-border)] px-3 py-2 text-sm text-text-primary transition-colors hover:border-[var(--color-border-mid)]"
              >
                <Copy size={15} />
                {copied ? t("actions.copied") : t("actions.copy_packet")}
              </button>
              <Link
                href={`/pacientes/${selected.patient.id}`}
                className="inline-flex items-center gap-2 rounded-input bg-brand-primary px-3 py-2 text-sm font-semibold text-on-primary"
              >
                <FileText size={15} />
                {t("actions.open_record")}
              </Link>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <div className="inline-flex min-w-max rounded-input border border-[var(--color-border)] bg-[var(--material-control)] p-1">
              {TABS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-semibold transition-colors",
                    tab === item ? "bg-brand-primary text-on-primary" : "text-text-muted hover:text-text-primary",
                  )}
                >
                  {tabIcon(item)}
                  {t(`tabs.${item}`)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {tab === "encounter" && (
          <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-card border border-[var(--color-border)] bg-surface p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-primary">{t("encounter.kicker")}</p>
                  <h3 className="mt-1 font-syne text-lg font-bold text-text-primary">{t("encounter.title")}</h3>
                  <p className="mt-1 text-sm text-text-muted">{t("encounter.body")}</p>
                </div>
                <span className="grid size-9 place-items-center rounded-input bg-brand-primary-soft-15 text-brand-primary">
                  <Sparkles size={17} />
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <ConsentBox
                  checked={consent.consent}
                  onChange={(checked) => setConsent((current) => ({ ...current, consent: checked }))}
                  title={t("encounter.consent.title")}
                  body={t("encounter.consent.body")}
                />
                <ConsentBox
                  checked={consent.minimum}
                  onChange={(checked) => setConsent((current) => ({ ...current, minimum: checked }))}
                  title={t("encounter.minimum.title")}
                  body={t("encounter.minimum.body")}
                />
              </div>

              <label className="mt-5 block">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{t("encounter.free_note_label")}</span>
                <textarea
                  value={freeNote}
                  onChange={(event) => setFreeNote(event.target.value)}
                  rows={4}
                  placeholder={t("encounter.free_note_placeholder")}
                  className="mt-2 w-full resize-none rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-brand-primary"
                />
              </label>

              <div className="mt-5 grid gap-3 lg:grid-cols-2">
                {SOAP_SECTIONS.map((section) => (
                  <SoapPanel
                    key={section}
                    title={t(`soap.sections.${section}`)}
                    items={soap[section]}
                    reviewed={reviewed[section]}
                    onReviewed={(checked) => setReviewed((current) => ({ ...current, [section]: checked }))}
                    reviewLabel={t("soap.reviewed")}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{t("signoff.title")}</p>
                <div className="mt-4 space-y-3">
                  <ChecklistLine done={consent.consent} label={t("signoff.consent")} />
                  <ChecklistLine done={consent.minimum} label={t("signoff.minimum")} />
                  <ChecklistLine done={allReviewed} label={t("signoff.review")} />
                  <ChecklistLine done={selected.alerts.length === 0 || reviewed.assessment} label={t("signoff.alerts")} />
                </div>
                <label className="mt-5 block">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                    {t("signoff.password_label")}
                  </span>
                  <input
                    type="password"
                    value={signaturePassword}
                    onChange={(event) => setSignaturePassword(event.target.value)}
                    placeholder={t("signoff.password_placeholder")}
                    autoComplete="current-password"
                    className="mt-2 w-full rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-brand-primary"
                  />
                </label>
                <button
                  type="button"
                  disabled={!readyToSign || !signaturePassword.trim() || signing}
                  onClick={signClinicalPacket}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-input bg-brand-primary px-4 py-3 text-sm font-bold text-on-primary transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ShieldCheck size={16} />
                  {signing ? t("signoff.signing") : t("signoff.ready_button")}
                </button>
                {signError && (
                  <p className="mt-3 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                    {signError}
                  </p>
                )}
                {ready && signResult && (
                  <p className="mt-3 rounded-input border border-brand-primary/30 bg-brand-primary-soft-10 px-3 py-2 text-xs text-brand-primary">
                    {t("signoff.ready_state", {
                      id: signResult.id.slice(0, 8),
                      hash: signResult.signatureHash.slice(0, 12),
                    })}
                  </p>
                )}
              </section>

              <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{t("signed_history.title")}</p>
                <div className="mt-4 space-y-3">
                  {selected.signedEncounters.length === 0 ? (
                    <p className="text-sm text-text-muted">{t("signed_history.empty")}</p>
                  ) : (
                    selected.signedEncounters.slice(0, 3).map((encounter) => (
                      <div key={encounter.id} className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-text-primary">{formatDate(encounter.signedAt, locale)}</p>
                            <p className="mt-1 font-mono text-[11px] text-text-muted">{encounter.signatureHash.slice(0, 18)}</p>
                          </div>
                          <span className="rounded-full border border-brand-primary/30 px-2 py-1 text-[10px] text-brand-primary">
                            {t(`signed_history.status.${encounter.status === "signed" ? "signed" : "other"}`)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{t("guardrails.title")}</p>
                <div className="mt-4 space-y-3">
                  {["human_review", "no_training", "provenance", "reauth"].map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <LockKeyhole size={14} className="mt-0.5 text-brand-primary" />
                      <p className="text-sm text-text-muted">{t(`guardrails.${item}`)}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </section>
        )}

        {tab === "timeline" && (
          <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
            <SectionTitle icon={<Activity size={18} />} title={t("timeline.title")} body={t("timeline.body")} />
            <div className="mt-5 divide-y divide-[var(--color-hairline)]">
              {selected.timeline.map((event) => (
                <div key={event.id} className="grid gap-3 py-4 md:grid-cols-[150px_minmax(0,1fr)_170px] md:items-start">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">{formatDate(event.date, locale)}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-widest text-text-muted">{t(`timeline.types.${event.type}`)}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-text-primary">{translateTimelineTitle(t, event.title)}</p>
                    {event.detail && <p className="mt-1 text-sm text-text-muted">{event.detail}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2 md:justify-end">
                    <span className="rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] text-text-muted">
                      {t(`timeline.sources.${event.source}`)}
                    </span>
                    <span className={cn("rounded-full border px-2 py-1 text-[10px]", event.verified ? "border-brand-primary/30 text-brand-primary" : "border-amber-400/30 text-amber-300")}>
                      {event.verified ? t("timeline.verified") : t("timeline.needs_review")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "safety" && (
          <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
            <SectionTitle icon={<AlertTriangle size={18} />} title={t("safety.title")} body={t("safety.body")} />
            <div className="mt-5 space-y-3">
              {alerts.length === 0 ? (
                <p className="rounded-input border border-brand-primary/30 bg-brand-primary-soft-10 px-4 py-3 text-sm text-brand-primary">
                  {t("safety.empty")}
                </p>
              ) : (
                alerts.map((alert) => <SafetyAlertRow key={alert.id} alert={alert} />)
              )}
            </div>
          </section>
        )}

        {tab === "carePlan" && (
          <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
            <SectionTitle icon={<Layers3 size={18} />} title={t("carePlan.title")} body={t("carePlan.body")} />
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {selected.carePlan.tasks.map((task) => (
                <div key={task.id} className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-text-primary">{t(`carePlan.tasks.${task.id}`)}</p>
                      <p className="mt-1 text-sm text-text-muted">{t(`carePlan.taskBodies.${task.id}`)}</p>
                    </div>
                    <ChevronRight size={16} className="text-text-muted" />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] text-text-muted">
                      {t(`carePlan.owners.${task.owner}`)}
                    </span>
                    <span className="rounded-full border border-brand-primary/30 px-2 py-1 text-[10px] text-brand-primary">
                      {t(`carePlan.status.${task.status}`)}
                    </span>
                    <span className="rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] text-text-muted">
                      {formatDate(task.due, locale)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "interoperability" && (
          <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="rounded-card border border-[var(--color-border)] bg-surface p-5">
              <SectionTitle icon={<FileJson size={18} />} title={t("fhir.title_short")} body={t("fhir.body")} />
              <pre className="mt-5 max-h-[430px] overflow-auto rounded-input border border-[var(--color-border)] bg-black/30 p-4 text-xs leading-relaxed text-text-muted">
                {JSON.stringify(fhirPreview, null, 2)}
              </pre>
            </div>
            <div className="rounded-card border border-[var(--color-border)] bg-surface p-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{t("rnds.title")}</p>
              <div className="mt-4 space-y-3">
                {["fhir_boundary", "provenance", "minimum", "homologation"].map((item) => (
                  <ChecklistLine key={item} done={item !== "homologation"} label={t(`rnds.items.${item}`)} />
                ))}
              </div>
            </div>
          </section>
        )}

        {tab === "outcomes" && (
          <section className="rounded-card border border-[var(--color-border)] bg-surface p-5">
            <SectionTitle icon={<ClipboardCheck size={18} />} title={t("outcomes.title")} body={t("outcomes.body")} />
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label={t("outcomes.patients")} value={cohort.patientCount} />
              <Metric label={t("outcomes.high_risk")} value={cohort.highRiskCount} />
              <Metric label={t("outcomes.avg_completeness")} value={`${cohort.avgCompleteness}%`} />
              <Metric label={t("outcomes.hormone_monitoring")} value={cohort.hormoneMonitoringCount} />
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function tabIcon(tab: Tab) {
  const common = { size: 14, strokeWidth: 2 };
  if (tab === "encounter") return <Sparkles {...common} />;
  if (tab === "timeline") return <Activity {...common} />;
  if (tab === "safety") return <AlertTriangle {...common} />;
  if (tab === "carePlan") return <Layers3 {...common} />;
  if (tab === "interoperability") return <FileJson {...common} />;
  return <ClipboardCheck {...common} />;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-3">
      <p className="text-[10px] uppercase tracking-widest text-text-muted">{label}</p>
      <p className="mt-2 font-syne text-2xl font-bold text-text-primary">{value}</p>
    </div>
  );
}

function ConsentBox({
  checked,
  onChange,
  title,
  body,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  body: string;
}) {
  return (
    <label className={cn(
      "flex cursor-pointer gap-3 rounded-input border p-4 transition-colors",
      checked ? "border-brand-primary bg-brand-primary-soft-10" : "border-[var(--color-border)] bg-[var(--material-card)]",
    )}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-1 size-4 accent-[var(--color-primary)]" />
      <span>
        <span className="block text-sm font-semibold text-text-primary">{title}</span>
        <span className="mt-1 block text-xs leading-relaxed text-text-muted">{body}</span>
      </span>
    </label>
  );
}

function SoapPanel({
  title,
  items,
  reviewed,
  onReviewed,
  reviewLabel,
}: {
  title: string;
  items: string[];
  reviewed: boolean;
  onReviewed: (checked: boolean) => void;
  reviewLabel: string;
}) {
  return (
    <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-semibold text-text-primary">{title}</h4>
        <label className="inline-flex items-center gap-2 text-[11px] text-text-muted">
          <input type="checkbox" checked={reviewed} onChange={(event) => onReviewed(event.target.checked)} className="size-4 accent-[var(--color-primary)]" />
          {reviewLabel}
        </label>
      </div>
      <ul className="mt-3 space-y-2">
        {items.map((item, index) => (
          <li key={`${title}-${index}`} className="flex gap-2 text-sm text-text-muted">
            <span className="mt-2 size-1.5 rounded-full bg-brand-primary" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChecklistLine({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className={cn(
        "mt-0.5 grid size-5 place-items-center rounded-full border",
        done ? "border-brand-primary bg-brand-primary text-on-primary" : "border-[var(--color-border)] text-text-muted",
      )}>
        {done && <Check size={12} />}
      </span>
      <p className={cn("text-sm", done ? "text-text-primary" : "text-text-muted")}>{label}</p>
    </div>
  );
}

function SectionTitle({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-9 place-items-center rounded-input bg-brand-primary-soft-15 text-brand-primary">{icon}</span>
      <div>
        <h3 className="font-syne text-lg font-bold text-text-primary">{title}</h3>
        <p className="mt-1 text-sm text-text-muted">{body}</p>
      </div>
    </div>
  );
}

function SafetyAlertRow({ alert }: { alert: MedicalSafetyAlert }) {
  const t = useTranslations("medical");
  return (
    <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full border px-2 py-1 text-[10px] font-semibold uppercase", severityClass(alert.severity))}>
              {t(`severity.${alert.severity}`)}
            </span>
            <span className="rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] text-text-muted">
              {alert.ruleVersion}
            </span>
          </div>
          <h4 className="mt-3 font-semibold text-text-primary">{t(`alerts.${alert.id}.title`)}</h4>
          <p className="mt-1 text-sm text-text-muted">{t(`alerts.${alert.id}.body`)}</p>
        </div>
        <div className="min-w-[180px] rounded-input border border-[var(--color-border)] bg-black/20 p-3">
          <p className="text-[10px] uppercase tracking-widest text-text-muted">{t("safety.inputs")}</p>
          <p className="mt-2 text-xs text-text-muted">{alert.inputs.join(", ")}</p>
        </div>
      </div>
    </div>
  );
}

function translateTimelineTitle(t: (key: string) => string, title: string) {
  const known = [
    "anamnese",
    "lab_exam",
    "checkin",
    "signed_encounter",
    "no_hormone_use",
    "trt_prescribed",
    "aas_harm_reduction",
    "missingMedicationReconciliation",
    "missingAllergyReview",
    "hormoneMonitoringOverdue",
    "labUnitReview",
    "rapidWeightShift",
    "elevatedRestingHeartRate",
    "lowSleepPattern",
  ];
  return known.includes(title) ? t(`timeline.titles.${title}`) : title;
}

function localizedSex(t: (key: string) => string, sex: string) {
  const normalized = sex.trim().toLowerCase();
  if (["male", "masculino", "m"].includes(normalized)) return t("patient_meta.sex_values.male");
  if (["female", "feminino", "f"].includes(normalized)) return t("patient_meta.sex_values.female");
  return t("patient_meta.sex_values.other");
}
