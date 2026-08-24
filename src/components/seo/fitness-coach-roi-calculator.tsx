"use client";

import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Calculator, Clock3, TrendingUp, Users } from "lucide-react";
import { trackEvent } from "@/lib/analytics/events";
import { MarketTrackedLink } from "@/components/seo/market-tracked-link";

type CalculatorState = {
  clients: number;
  monthlyFee: number;
  retentionLift: number;
  hoursSaved: number;
  hourlyValue: number;
};

type LeadStatus = "idle" | "submitting" | "success" | "error";

const PRESETS: Array<{ label: string; state: CalculatorState }> = [
  {
    label: "Solo coach",
    state: { clients: 18, monthlyFee: 180, retentionLift: 6, hoursSaved: 10, hourlyValue: 45 },
  },
  {
    label: "Growing coach",
    state: { clients: 42, monthlyFee: 220, retentionLift: 8, hoursSaved: 22, hourlyValue: 55 },
  },
  {
    label: "Studio team",
    state: { clients: 95, monthlyFee: 160, retentionLift: 10, hoursSaved: 46, hourlyValue: 65 },
  },
];

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FitnessCoachRoiCalculator() {
  const [state, setState] = useState<CalculatorState>(PRESETS[1]!.state);
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadStatus, setLeadStatus] = useState<LeadStatus>("idle");
  const [leadError, setLeadError] = useState<string | null>(null);

  const result = useMemo(() => {
    const retainedRevenue = state.clients * state.monthlyFee * (state.retentionLift / 100);
    const adminValue = state.hoursSaved * state.hourlyValue;
    const monthlyImpact = retainedRevenue + adminValue;
    return {
      retainedRevenue,
      adminValue,
      monthlyImpact,
      annualImpact: monthlyImpact * 12,
    };
  }, [state]);

  function update<K extends keyof CalculatorState>(key: K, value: CalculatorState[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setState(preset.state);
    trackEvent("seo_roi_calculator_used", {
      market: "US",
      route: "/en/fitness-coach-software",
      intent: "fitness_coach_software",
      preset: preset.label,
      clients: preset.state.clients,
      monthly_fee: preset.state.monthlyFee,
      retention_lift: preset.state.retentionLift,
      hours_saved: preset.state.hoursSaved,
    });
  }

  async function handleEstimateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLeadError(null);

    if (leadName.trim().length < 2) {
      setLeadStatus("error");
      setLeadError("Add your name so we can label the estimate.");
      return;
    }

    if (!EMAIL_REGEX.test(leadEmail.trim())) {
      setLeadStatus("error");
      setLeadError("Use a valid work email.");
      return;
    }

    setLeadStatus("submitting");

    try {
      const searchParams = new URLSearchParams(window.location.search);
      const roundedResult = {
        retainedRevenue: Math.round(result.retainedRevenue),
        adminValue: Math.round(result.adminValue),
        monthlyImpact: Math.round(result.monthlyImpact),
        annualImpact: Math.round(result.annualImpact),
      };

      const response = await fetch("/api/leads/doctor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName.trim(),
          email: leadEmail.trim().toLowerCase(),
          specialty: "personal_trainer",
          current_clients_per_month: state.clients,
          source: "fitness-coach-roi-calculator",
          intent: "fitness_coach_software",
          lead_magnet: "roi_estimate",
          why_apexy: "Requested a fitness coach software ROI estimate from /en/fitness-coach-software.",
          calculator_estimate: {
            clients: state.clients,
            monthly_fee: state.monthlyFee,
            retention_lift: state.retentionLift,
            hours_saved: state.hoursSaved,
            hourly_value: state.hourlyValue,
            retained_revenue: roundedResult.retainedRevenue,
            admin_value: roundedResult.adminValue,
            monthly_impact: roundedResult.monthlyImpact,
            annual_impact: roundedResult.annualImpact,
            currency: "USD",
          },
          utm_source: searchParams.get("utm_source") ?? undefined,
          utm_medium: searchParams.get("utm_medium") ?? undefined,
          utm_campaign: searchParams.get("utm_campaign") ?? undefined,
          referrer_url: document.referrer || undefined,
        }),
      });

      const data = (await response.json()) as { success?: boolean; error?: string };
      if (!response.ok || !data.success) {
        throw new Error(data.error ?? "We could not save this estimate right now.");
      }

      trackEvent("seo_roi_estimate_requested", {
        market: "US",
        route: "/en/fitness-coach-software",
        intent: "fitness_coach_software",
        lead_magnet: "roi_estimate",
        clients: state.clients,
        monthly_fee: state.monthlyFee,
        monthly_impact: roundedResult.monthlyImpact,
        annual_impact: roundedResult.annualImpact,
        currency: "USD",
      });

      setLeadStatus("success");
    } catch (error) {
      setLeadStatus("error");
      setLeadError(error instanceof Error ? error.message : "We could not save this estimate right now.");
    }
  }

  return (
    <section className="border-t border-[var(--color-border)] px-6 py-16 md:px-12 md:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-3 py-1 text-xs font-semibold text-brand-primary">
              <Calculator className="size-3.5" />
              Value calculator
            </div>
            <h2 className="font-syne text-3xl font-extrabold tracking-tight md:text-4xl">
              Estimate the monthly value of cleaner coaching operations.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)] md:text-base">
              Model retained revenue plus admin time recovered from better plans, follow-up, client context, and growth workflows.
            </p>
          </div>
          <MarketTrackedLink
            href="/signup-pro"
            analytics={{
              market: "US",
              route: "/en/fitness-coach-software",
              intent: "fitness_coach_software",
              placement: "roi_calculator_cta",
              label: "Start professional setup",
            }}
            className="inline-flex w-fit items-center rounded-full bg-brand-primary px-5 py-3 text-sm font-semibold text-[var(--color-on-primary)] transition hover:opacity-90"
          >
            Start professional setup
          </MarketTrackedLink>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_0.82fr]">
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-5 md:p-6">
            <div className="mb-6 flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-full border border-[var(--color-border)] px-4 py-2 text-xs font-semibold text-[var(--color-text)] transition hover:border-brand-primary-soft-30 hover:text-brand-primary"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <RangeField
                label="Active clients"
                value={state.clients}
                min={5}
                max={160}
                step={1}
                suffix="clients"
                onChange={(value) => update("clients", value)}
              />
              <RangeField
                label="Average monthly fee"
                value={state.monthlyFee}
                min={50}
                max={500}
                step={10}
                prefix="$"
                onChange={(value) => update("monthlyFee", value)}
              />
              <RangeField
                label="Retention lift"
                value={state.retentionLift}
                min={1}
                max={20}
                step={1}
                suffix="%"
                onChange={(value) => update("retentionLift", value)}
              />
              <RangeField
                label="Admin hours saved"
                value={state.hoursSaved}
                min={2}
                max={80}
                step={1}
                suffix="hrs/mo"
                onChange={(value) => update("hoursSaved", value)}
              />
              <RangeField
                label="Hourly value"
                value={state.hourlyValue}
                min={20}
                max={150}
                step={5}
                prefix="$"
                onChange={(value) => update("hourlyValue", value)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-5 md:p-6">
            <p className="mb-4 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">
              Estimated value
            </p>
            <div className="mb-6">
              <p className="font-syne text-5xl font-extrabold text-brand-primary md:text-6xl">
                {money.format(result.monthlyImpact)}
              </p>
              <p className="mt-2 text-sm text-[var(--color-muted)]">estimated monthly impact</p>
            </div>

            <div className="grid gap-3">
              <ResultRow
                icon={<TrendingUp className="size-4" />}
                label="Retained revenue"
                value={money.format(result.retainedRevenue)}
              />
              <ResultRow
                icon={<Clock3 className="size-4" />}
                label="Admin time recovered"
                value={money.format(result.adminValue)}
              />
              <ResultRow
                icon={<Users className="size-4" />}
                label="Annualized value"
                value={money.format(result.annualImpact)}
              />
            </div>

            <p className="mt-5 text-xs leading-relaxed text-[var(--color-muted)]">
              Directional estimate only. Actual impact depends on pricing, retention, workflows, service quality, and how consistently the team uses the system.
            </p>

            <form onSubmit={handleEstimateSubmit} className="mt-6 border-t border-brand-primary-soft-30 pt-5">
              <div className="mb-3">
                <p className="text-sm font-semibold text-[var(--color-text)]">Send this estimate</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                  Get the modeled numbers and professional setup path in your inbox.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <LeadInput
                  label="Name"
                  type="text"
                  value={leadName}
                  onChange={setLeadName}
                  placeholder="Alex Morgan"
                  autoComplete="name"
                />
                <LeadInput
                  label="Work email"
                  type="email"
                  value={leadEmail}
                  onChange={setLeadEmail}
                  placeholder="alex@studio.com"
                  autoComplete="email"
                />
              </div>
              <button
                type="submit"
                disabled={leadStatus === "submitting" || leadStatus === "success"}
                className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-brand-primary px-5 py-3 text-sm font-semibold text-[var(--color-on-primary)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {leadStatus === "submitting"
                  ? "Sending..."
                  : leadStatus === "success"
                    ? "Estimate sent"
                    : "Email my estimate"}
              </button>
              {leadStatus === "success" && (
                <p role="status" className="mt-3 text-xs font-medium text-brand-primary">
                  Done. We received your request and saved the estimate for follow-up.
                </p>
              )}
              {leadStatus === "error" && leadError && (
                <p role="alert" className="mt-3 text-xs font-medium text-red-400">
                  {leadError}
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold text-[var(--color-text)]">
        <span>{label}</span>
        <span className="font-mono text-xs text-brand-primary">
          {prefix}
          {value}
          {suffix ? ` ${suffix}` : ""}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--material-control)] accent-brand-primary"
      />
    </label>
  );
}

function LeadInput({
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  label: string;
  type: "text" | "email";
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--color-muted)]">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm text-[var(--color-text)] outline-none transition focus:border-brand-primary"
      />
    </label>
  );
}

function ResultRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg2)] px-4 py-3">
      <div className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
        <span className="text-brand-primary">{icon}</span>
        <span>{label}</span>
      </div>
      <span className="font-syne text-lg font-extrabold text-[var(--color-text)]">{value}</span>
    </div>
  );
}
