import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  Banknote,
  BellRing,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Gauge,
  Landmark,
  Mail,
  MessageCircle,
  Percent,
  ReceiptText,
  Repeat2,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { untyped } from "@/lib/supabase/untyped";
import { GanhosMonthlyChart } from "@/components/doctor/ganhos/monthly-chart";
import { GanhosPaymentsList, type PaymentRow } from "@/components/doctor/ganhos/payments-list";
import { PageHeader } from "@/components/doctor/page-header";
import { CFOInsights, type CFOInsight } from "@/components/doctor/ganhos/cfo-insights";
import { CountUp } from "@/components/doctor/dashboard/count-up";
import { createFinanceExpenseAction } from "./actions";
import { normalizePayoutSettings } from "@/lib/payouts/settings";
import { getLatestAuditedPayoutSettings } from "@/lib/payouts/settings-query";

const COMMISSION_RATE = 0.15;

export const dynamic = "force-dynamic";

function formatCents(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
const MONTH_SHORT = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];

function formatBRL(v: number): string { return v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 }); }

type PaymentRaw = {
  id: string; amount: number | string; status: string;
  created_at: string; paid_at: string | null;
  appointments: {
    id: string; type: string;
    patients: { profiles: { name: string } | { name: string }[] | null } | null;
    available_slots: { date: string } | { date: string }[] | null;
  } | null;
};

type ExpenseRaw = {
  id: string;
  name: string;
  category: string;
  amount: number | string;
  expense_date: string;
  recurrence: string;
  status: string;
};

type ExpenseRow = {
  id: string;
  name: string;
  category: string;
  amount: number;
  expense_date: string;
  recurrence: string;
  status: string;
};

type GanhosSearchParams = {
  visao?: string;
};

type FinanceDrilldownKey = "recebido" | "despesas" | "lucro" | "inadimplencia";

const FINANCE_DRILLDOWN_KEYS: FinanceDrilldownKey[] = ["recebido", "despesas", "lucro", "inadimplencia"];

const FINANCE_DRILLDOWN_LABEL: Record<FinanceDrilldownKey, string> = {
  recebido: "Recebido no mês",
  despesas: "Despesas do mês",
  lucro: "Lucro líquido real",
  inadimplencia: "Inadimplência",
};

const FINANCE_DRILLDOWN_ICON: Record<FinanceDrilldownKey, LucideIcon> = {
  recebido: Banknote,
  despesas: ReceiptText,
  lucro: CircleDollarSign,
  inadimplencia: TrendingDown,
};

const CATEGORY_LABEL: Record<string, string> = {
  operacao: "Operação",
  marketing: "Marketing",
  impostos: "Impostos",
  equipe: "Equipe",
  equipamentos: "Equipamentos",
  software: "Software",
  outros: "Outros",
};

const PAYMENT_TYPE_LABEL: Record<string, string> = {
  primeira_consulta: "1ª consulta",
  retorno: "Retorno",
  reagendamento: "Reagendamento",
  outro: "Outro",
};

function daysSince(dateLike: string | null | undefined, now: Date) {
  if (!dateLike) return 0;
  const d = new Date(dateLike);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((now.getTime() - d.getTime()) / 86_400_000));
}

function defaultNextPayoutISO(now: Date): string {
  const baseMonth = now.getUTCDate() >= 5 ? now.getUTCMonth() + 1 : now.getUTCMonth();
  return new Date(Date.UTC(now.getUTCFullYear(), baseMonth, 5, 12, 0, 0)).toISOString();
}

function normalizeFinanceView(value: string | undefined): FinanceDrilldownKey {
  return FINANCE_DRILLDOWN_KEYS.includes(value as FinanceDrilldownKey)
    ? (value as FinanceDrilldownKey)
    : "recebido";
}

export default async function GanhosPage({
  searchParams,
}: {
  searchParams?: Promise<GanhosSearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const activeFinanceView = normalizeFinanceView(params.visao);
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const doctorQuery = await supabase
    .from("doctors")
    .select("id, payout_pix_key, payout_pix_key_type, payout_auto_enabled, payout_minimum_cents, payout_terms_accepted_at")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const fallbackDoctorQuery = doctorQuery.error
    ? await supabase
        .from("doctors")
        .select("id, payout_pix_key, payout_pix_key_type")
        .eq("profile_id", profile.id)
        .maybeSingle()
    : null;
  const doctor = doctorQuery.data ?? (fallbackDoctorQuery?.data
    ? {
        ...fallbackDoctorQuery.data,
        payout_auto_enabled: null,
        payout_minimum_cents: null,
        payout_terms_accepted_at: null,
      }
    : null);
  const doctorId = doctor?.id ?? "";
  const hasPixKey = !!doctor?.payout_pix_key;
  const auditedPayoutSettings = doctorQuery.error ? await getLatestAuditedPayoutSettings(supabase, profile.id) : null;
  const payoutSettings = normalizePayoutSettings(auditedPayoutSettings ?? doctor);

  // Receita de assinaturas (Pro + Master) — pendente de payout
  const { data: pendingEarnings } = doctorId
    ? await supabase
        .from("specialist_earnings")
        .select("id, source_type, specialist_amount_cents, earned_at, patient_id")
        .eq("doctor_id", doctorId)
        .is("payout_id", null)
        .order("earned_at", { ascending: false })
    : { data: [] };

  const pendingTotalCents = (pendingEarnings ?? []).reduce(
    (s, e) => s + (e.specialist_amount_cents ?? 0),
    0,
  );

  // Pacientes ativos por tier
  const { count: activeProCount } = doctorId
    ? await supabase
        .from("specialist_assignments")
        .select("*", { count: "exact", head: true })
        .eq("doctor_id", doctorId)
        .eq("tier", "pro")
        .is("ended_at", null)
    : { count: 0 };

  const { count: activeMasterCount } = doctorId
    ? await supabase
        .from("specialist_assignments")
        .select("*", { count: "exact", head: true })
        .eq("doctor_id", doctorId)
        .eq("tier", "master")
        .is("ended_at", null)
    : { count: 0 };

  // Payouts recentes
  const { data: recentPayouts } = doctorId
    ? await supabase
        .from("specialist_payouts")
        .select("id, period_start, period_end, total_specialist_cents, status, paid_at, scheduled_for")
        .eq("doctor_id", doctorId)
        .order("period_end", { ascending: false })
        .limit(6)
    : { data: [] };

  const now = new Date();
  const payoutAutoEnabled = payoutSettings.autoEnabled;
  const payoutMinimumCents = payoutSettings.minimumCents;
  const payoutReady = hasPixKey && payoutAutoEnabled;
  const pendingPayoutRows = (recentPayouts ?? []).filter((p) => p.status === "pending");
  const processingPayoutRows = (recentPayouts ?? []).filter((p) => p.status === "processing");
  const failedPayoutRows = (recentPayouts ?? []).filter((p) => p.status === "failed");
  const scheduledPayoutCents = pendingPayoutRows.reduce((s, p) => s + (p.total_specialist_cents ?? 0), 0);
  const processingPayoutCents = processingPayoutRows.reduce((s, p) => s + (p.total_specialist_cents ?? 0), 0);
  const paidPayoutCents = (recentPayouts ?? [])
    .filter((p) => p.status === "paid")
    .reduce((s, p) => s + (p.total_specialist_cents ?? 0), 0);
  const nextPayoutISO =
    pendingPayoutRows
      .map((p) => p.scheduled_for)
      .filter((value): value is string => Boolean(value))
      .sort()[0] ?? defaultNextPayoutISO(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthStartISO = monthStart.toISOString().slice(0, 10);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const { data: rawPayments } = doctorId
    ? await supabase.from("payments")
        .select(`id, amount, status, created_at, paid_at,
           appointments!inner (id, type, doctor_id,
             patients!inner ( profiles!inner (name) ),
             available_slots ( date ))`)
        .eq("appointments.doctor_id", doctorId)
        .gte("created_at", sixMonthsAgo.toISOString())
        .order("created_at", { ascending: false })
    : { data: [] as PaymentRaw[] };

  const payments: PaymentRow[] = (rawPayments ?? []).map((p) => {
    const appt = Array.isArray(p.appointments) ? p.appointments[0] : p.appointments;
    const patient = appt?.patients ? (Array.isArray(appt.patients) ? appt.patients[0] : appt.patients) : null;
    const pprof = patient?.profiles ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    const slot = appt?.available_slots ? (Array.isArray(appt.available_slots) ? appt.available_slots[0] : appt.available_slots) : null;
    return {
      id: p.id, amount: Number(p.amount), status: p.status,
      created_at: p.created_at, paid_at: p.paid_at,
      patient_name: (pprof as { name?: string } | null)?.name ?? "—",
      appointment_type: appt?.type ?? null,
      appointment_date: slot?.date ?? null,
    };
  });

  const expensesResult = doctorId
    ? await untyped(supabase)
        .from("doctor_finance_expenses")
        .select("id, name, category, amount, expense_date, recurrence, status")
        .eq("doctor_id", doctorId)
        .gte("expense_date", monthStartISO)
        .order("expense_date", { ascending: false })
    : { data: [] as ExpenseRaw[], error: null };

  const expenseRows: ExpenseRow[] = !expensesResult.error
    ? ((expensesResult.data ?? []) as ExpenseRaw[]).map((expense) => ({
        id: expense.id,
        name: expense.name,
        category: expense.category,
        amount: Number(expense.amount),
        expense_date: expense.expense_date,
        recurrence: expense.recurrence,
        status: expense.status,
      }))
    : [];

  const thisMonth = payments.filter((p) => new Date(p.created_at) >= monthStart);
  const paidThisMonth = thisMonth.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const pendingThisMonth = thisMonth.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  const paidCount = thisMonth.filter((p) => p.status === "paid").length;
  const avgTicket = paidCount > 0 ? paidThisMonth / paidCount : 0;
  const pendingPayments = payments.filter((p) => p.status === "pending");
  const overdueNegotiationPayments = pendingPayments.filter((p) => daysSince(p.appointment_date ?? p.created_at, now) > 30);
  const overdueNegotiationTotal = overdueNegotiationPayments.reduce((s, p) => s + p.amount, 0);
  const overdueNegotiationIds = new Set(overdueNegotiationPayments.map((p) => p.id));
  const currentStatementPayments = payments.filter((p) => !overdueNegotiationIds.has(p.id));
  const pendingAll = pendingPayments.reduce((s, p) => s + p.amount, 0);
  const collectionBase = paidThisMonth + pendingAll;
  const delinquencyRate = collectionBase > 0 ? (overdueNegotiationTotal / collectionBase) * 100 : 0;

  const activeExpenses = expenseRows.filter((expense) => expense.status !== "cancelada");
  const operatingExpenses = activeExpenses
    .filter((expense) => expense.category !== "impostos")
    .reduce((s, expense) => s + expense.amount, 0);
  const recordedTaxes = activeExpenses
    .filter((expense) => expense.category === "impostos")
    .reduce((s, expense) => s + expense.amount, 0);
  const estimatedTaxes = recordedTaxes > 0 ? recordedTaxes : Math.round(paidThisMonth * 0.06);
  const platformCommissionThisMonth = paidThisMonth * COMMISSION_RATE;
  const netProfitThisMonth = paidThisMonth - operatingExpenses - estimatedTaxes - platformCommissionThisMonth;
  const profitMargin = paidThisMonth > 0 ? (netProfitThisMonth / paidThisMonth) * 100 : 0;
  const activeSubscriberCount = (activeProCount ?? 0) + (activeMasterCount ?? 0);
  const subscriptionMrr = (activeProCount ?? 0) * 24 + (activeMasterCount ?? 0) * 120;
  const ltvEstimate = subscriptionMrr * 9;
  const next30 = new Date(now);
  next30.setDate(next30.getDate() + 30);
  const next60 = new Date(now);
  next60.setDate(next60.getDate() + 60);
  const futurePending30 = pendingPayments
    .filter((p) => {
      if (!p.appointment_date) return false;
      const date = new Date(`${p.appointment_date}T00:00:00`);
      return date >= now && date <= next30;
    })
    .reduce((s, p) => s + p.amount, 0);
  const futurePending60 = pendingPayments
    .filter((p) => {
      if (!p.appointment_date) return false;
      const date = new Date(`${p.appointment_date}T00:00:00`);
      return date >= now && date <= next60;
    })
    .reduce((s, p) => s + p.amount, 0);
  const revenueForecast30 = subscriptionMrr + futurePending30 + (pendingTotalCents / 100);
  const revenueForecast60 = (subscriptionMrr * 2) + futurePending60 + (pendingTotalCents / 100);
  const ltvPerActivePatient = activeSubscriberCount > 0 ? ltvEstimate / activeSubscriberCount : 0;

  const totalPaid = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const totalCommission = totalPaid * COMMISSION_RATE;
  const totalNet = totalPaid - totalCommission;

  const byPatient = new Map<string, number>();
  for (const p of payments) {
    if (p.status !== "paid") continue;
    byPatient.set(p.patient_name, (byPatient.get(p.patient_name) ?? 0) + p.amount);
  }
  const topPatients = Array.from(byPatient.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const byType = new Map<string, number>();
  for (const p of payments) {
    if (p.status !== "paid") continue;
    const t = p.appointment_type ?? "outro";
    byType.set(t, (byType.get(t) ?? 0) + p.amount);
  }

  const months: Array<{ key: string; month: string; paid: number; pending: number; label: string; projected?: boolean }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`;
    months.push({ key, month: MONTH_SHORT[d.getMonth()], paid: 0, pending: 0, label: `${MONTH_SHORT[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}` });
  }
  for (const p of payments) {
    const d = new Date(p.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`;
    const bucket = months.find((m) => m.key === key);
    if (!bucket) continue;
    if (p.status === "paid") bucket.paid += p.amount;
    else if (p.status === "pending") bucket.pending += p.amount;
  }

  const lastThreePaid = months.slice(-3).map((m) => m.paid).filter((value) => value > 0);
  const averagePaidLastThree = lastThreePaid.length > 0
    ? lastThreePaid.reduce((s, value) => s + value, 0) / lastThreePaid.length
    : 0;
  const projectionBase = Math.max(subscriptionMrr, Math.round(averagePaidLastThree * 0.35 + subscriptionMrr));
  const projectedMonths = Array.from({ length: 3 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i + 1, 1);
    return {
      key: `projection-${i}`,
      month: MONTH_SHORT[d.getMonth()],
      paid: projectionBase,
      pending: 0,
      label: `${MONTH_SHORT[d.getMonth()]}/${String(d.getFullYear()).slice(-2)} projetado`,
      projected: true,
    };
  });
  const chartMonths = [...months, ...projectedMonths];

  const TYPE_LABEL: Record<string, string> = {
    primeira_consulta: "1ª consulta", retorno: "Retorno", reagendamento: "Reagendamento", outro: "Outro",
  };

  // ── CFO insights — derived from real data, no AI engine ────────────────
  const insights: CFOInsight[] = [];
  const lastMonth = months[months.length - 2];
  const thisMonthBucket = months[months.length - 1];
  if (lastMonth && thisMonthBucket && lastMonth.paid > 0) {
    const delta = ((thisMonthBucket.paid - lastMonth.paid) / lastMonth.paid) * 100;
    if (delta >= 10) {
      insights.push({ tone: "positive", text: `Receita do mês está ${delta.toFixed(0)}% acima de ${lastMonth.month}. Mantenha o ritmo de captação.` });
    } else if (delta <= -10) {
      insights.push({ tone: "warning", text: `Receita ${Math.abs(delta).toFixed(0)}% abaixo de ${lastMonth.month}. Reabra horários ou considere uma campanha de retorno.` });
    }
  }
  if (pendingThisMonth > paidThisMonth * 0.3 && pendingThisMonth > 200) {
    insights.push({ tone: "warning", text: `R$ ${formatBRL(pendingThisMonth)} pendentes (${((pendingThisMonth / (paidThisMonth + pendingThisMonth)) * 100).toFixed(0)}% do total). Considere lembrete via WhatsApp.` });
  }
  if (topPatients.length > 0 && totalPaid > 0) {
    const topShare = (topPatients[0][1] / totalPaid) * 100;
    if (topShare >= 30) {
      insights.push({ tone: "tip", text: `${topPatients[0][0]} representa ${topShare.toFixed(0)}% da receita 6m. Diversificar reduz risco de churn.` });
    }
  }
  if (byType.size >= 2) {
    const sortedTypes = Array.from(byType.entries()).sort((a, b) => b[1] - a[1]);
    const [topType, topAmount] = sortedTypes[0];
    const topTypePct = (topAmount / totalPaid) * 100;
    insights.push({ tone: "neutral", text: `${TYPE_LABEL[topType] ?? topType} é seu motor (${topTypePct.toFixed(0)}% da receita). ${topType === "retorno" ? "Boa retenção." : "Diversifique se virar dependente."}` });
  }
  if (avgTicket > 0) {
    insights.push({ tone: "tip", text: `Ticket médio R$ ${avgTicket.toFixed(0)} este mês. Pacotes trimestrais costumam aumentar LTV em 20-30%.` });
  }
  if (overdueNegotiationTotal > 0) {
    insights.push({ tone: "warning", text: `R$ ${formatBRL(overdueNegotiationTotal)} estão em atraso acima de 30 dias. Mova para negociação e acione a régua automática.` });
  }
  if (paidThisMonth > 0 && operatingExpenses === 0) {
    insights.push({ tone: "tip", text: "Nenhuma despesa operacional lançada neste mês. Cadastre custos fixos para o lucro líquido ficar real." });
  }
  if (paidThisMonth > 0 && netProfitThisMonth > 0) {
    insights.push({ tone: "positive", text: `Margem líquida estimada em ${profitMargin.toFixed(0)}%. Proteja essa margem com controle de impostos e custos recorrentes.` });
  }

  return (
    <div data-design="2.0" className="mx-auto max-w-[1380px] space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <PageHeader
          title="Ganhos"
          subtitle="Fluxo de caixa, despesas, lucro real e previsibilidade das cobranças."
        />

        <div className="flex flex-wrap items-center gap-2">
          <BankSyncPill />
          <Link
            href="/preferencias/negocio/recebimentos"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-all hover:-translate-y-0.5 ${
              payoutReady
                ? "border-[rgb(var(--color-primary-rgb)/0.25)] bg-[rgb(var(--color-primary-rgb)/0.08)] text-brand-primary"
                : "border-[var(--brand-orange)]/30 bg-brand-orange/10 text-brand-orange"
            }`}
          >
            <Wallet size={13} />
            {payoutReady ? "Repasse automatico ativo" : hasPixKey ? "Ativar repasse automatico" : "Configurar recebimento"}
          </Link>
        </div>
      </div>

      <ApexyBalancePanel
        availableCents={pendingTotalCents}
        scheduledCents={scheduledPayoutCents}
        processingCents={processingPayoutCents}
        paidCents={paidPayoutCents}
        minimumCents={payoutMinimumCents}
        nextPayoutISO={nextPayoutISO}
        hasPixKey={hasPixKey}
        autoEnabled={payoutAutoEnabled}
        failedCount={failedPayoutRows.length}
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <FinanceMetricCard
          title="Recebido no mês"
          iconVariant="received"
          value={Math.round(paidThisMonth)}
          prefix="R$ "
          tone="revenue"
          subtitle={pendingThisMonth > 0 ? `+ R$ ${formatBRL(pendingThisMonth)} pendente no mês` : "Entrada confirmada no caixa"}
          href="/ganhos?visao=recebido#detalhe-financeiro"
          active={activeFinanceView === "recebido"}
          cta="Abrir extrato"
        >
          <div className="grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-4">
            <MiniMetric label="Cobranças" value={String(thisMonth.length)} />
            <MiniMetric label="Ticket médio" value={`R$ ${formatBRL(avgTicket)}`} />
            <MiniMetric label="Pagas" value={String(paidCount)} />
          </div>
        </FinanceMetricCard>

        <FinanceMetricCard
          title="Despesas do mês"
          iconVariant="expenses"
          value={Math.round(operatingExpenses)}
          prefix="R$ "
          tone="expense"
          subtitle={activeExpenses.length > 0 ? `${activeExpenses.length} custo(s) lançado(s)` : "Cadastre custos para fechar a margem"}
          href="/ganhos?visao=despesas#detalhe-financeiro"
          active={activeFinanceView === "despesas"}
          cta="Ver custos"
        >
          <div className="space-y-2 border-t border-[var(--color-border)] pt-4 text-xs">
            <div className="flex items-center justify-between text-text-muted">
              <span>Impostos</span>
              <span className="font-semibold text-text-primary">R$ {formatBRL(estimatedTaxes)}</span>
            </div>
            <div className="flex items-center justify-between text-text-muted">
              <span>Comissão Apexy</span>
              <span className="font-semibold text-text-primary">R$ {formatBRL(platformCommissionThisMonth)}</span>
            </div>
          </div>
        </FinanceMetricCard>

        <FinanceMetricCard
          title="Lucro líquido real"
          iconVariant="profit"
          value={Math.abs(Math.round(netProfitThisMonth))}
          prefix={netProfitThisMonth < 0 ? "- R$ " : "R$ "}
          tone={netProfitThisMonth >= 0 ? "profit" : "warning"}
          subtitle={`${profitMargin.toFixed(0)}% de margem estimada`}
          href="/ganhos?visao=lucro#detalhe-financeiro"
          active={activeFinanceView === "lucro"}
          cta="Entender lucro"
        >
          <div className="space-y-2 border-t border-[var(--color-border)] pt-4 text-xs">
            <div className="flex items-center justify-between text-text-muted">
              <span>Bruto 6 meses</span>
              <span className="font-semibold text-text-primary">R$ {formatBRL(totalPaid)}</span>
            </div>
            <div className="flex items-center justify-between text-text-muted">
              <span>Líquido 6 meses</span>
              <span className="font-semibold text-text-primary">R$ {formatBRL(totalNet)}</span>
            </div>
          </div>
        </FinanceMetricCard>

        <FinanceMetricCard
          title="Inadimplência"
          iconVariant="delinquency"
          value={Math.round(delinquencyRate)}
          suffix="%"
          tone={delinquencyRate >= 20 ? "risk" : "profit"}
          subtitle={`R$ ${formatBRL(overdueNegotiationTotal)} em atraso/negociação`}
          href="/ganhos?visao=inadimplencia#detalhe-financeiro"
          active={activeFinanceView === "inadimplencia"}
          cta="Recuperar"
        >
          <div className="space-y-2 border-t border-[var(--color-border)] pt-4 text-xs">
            <div className="flex items-center justify-between text-text-muted">
              <span>A receber total</span>
              <span className="font-semibold text-text-primary">R$ {formatBRL(pendingAll)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full theme-progress-track">
              <div
                className="h-full rounded-full bg-[var(--brand-orange)] shadow-[0_0_16px_rgba(245,135,74,0.35)]"
                style={{ width: `${Math.min(100, Math.max(4, delinquencyRate))}%` }}
              />
            </div>
          </div>
        </FinanceMetricCard>
      </section>

      <FinanceDrilldownPanel
        activeView={activeFinanceView}
        paidThisMonth={paidThisMonth}
        pendingThisMonth={pendingThisMonth}
        thisMonthCount={thisMonth.length}
        paidCount={paidCount}
        avgTicket={avgTicket}
        operatingExpenses={operatingExpenses}
        activeExpenses={activeExpenses}
        estimatedTaxes={estimatedTaxes}
        platformCommissionThisMonth={platformCommissionThisMonth}
        netProfitThisMonth={netProfitThisMonth}
        profitMargin={profitMargin}
        totalPaid={totalPaid}
        totalNet={totalNet}
        pendingAll={pendingAll}
        overdueTotal={overdueNegotiationTotal}
        delinquencyRate={delinquencyRate}
        payments={currentStatementPayments}
        latePayments={overdueNegotiationPayments}
        topPatients={topPatients}
      />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="relative overflow-hidden rounded-card theme-accent-panel p-5">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[rgb(var(--color-primary-rgb)/0.12)] blur-3xl" />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-brand-primary">
                <CalendarClock size={12} />
                Assinaturas ativas
              </div>
              <h2 className="font-syne text-2xl font-bold text-text-primary">Receita recorrente sob controle</h2>
              <p className="mt-1 max-w-2xl text-sm text-text-muted">
                MRR, previsão 30/60 dias e LTV médio por paciente em um único bloco.
              </p>
            </div>
            {!payoutReady && (
              <Link href="/preferencias/negocio/recebimentos" className="rounded-full border border-brand-orange/30 bg-brand-orange/10 px-3 py-2 text-xs font-semibold text-brand-orange transition-colors hover:bg-brand-orange/15">
                {hasPixKey ? "Repasse automatico pausado" : "Chave PIX pendente"}
              </Link>
            )}
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SubscriptionMetric label="MRR" value={`R$ ${formatBRL(subscriptionMrr)}`} hint={`${activeSubscriberCount} paciente(s)`} />
            <SubscriptionMetric label="Receita 30d" value={`R$ ${formatBRL(revenueForecast30)}`} hint="MRR + cobranças abertas" />
            <SubscriptionMetric label="Receita 60d" value={`R$ ${formatBRL(revenueForecast60)}`} hint="previsão recorrente" />
            <SubscriptionMetric label="LTV médio" value={`R$ ${formatBRL(ltvPerActivePatient)}`} hint="por paciente ativo" />
          </div>

          <div className="relative mt-5 grid grid-cols-1 gap-3 border-t border-[var(--color-border)] pt-5 lg:grid-cols-[1fr_280px]">
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-text-muted">Projeção dos próximos 3 meses</p>
              <div className="grid grid-cols-3 gap-2">
                {projectedMonths.map((month, index) => (
                  <div key={month.key} className="rounded-2xl border border-dashed border-[rgb(var(--color-primary-rgb)/0.22)] bg-[var(--theme-subpanel-bg)] p-3">
                    <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-widest text-text-muted">
                      <span>{month.month}</span>
                      <span>{index + 1}M</span>
                    </div>
                    <p className="font-syne text-lg font-bold text-text-primary">R$ {formatBRL(month.paid)}</p>
                    <p className="mt-1 text-[10px] text-text-muted">base MRR ativo</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl theme-subpanel p-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-text-muted">Repasses recentes</p>
              {recentPayouts && recentPayouts.length > 0 ? (
                <ul className="space-y-2">
                  {recentPayouts.slice(0, 3).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate text-text-muted">
                        {new Date(p.period_start).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}
                      </span>
                      <span className="font-semibold text-text-primary">R$ {formatCents(p.total_specialist_cents)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-text-muted">Sem repasses fechados ainda.</p>
              )}
            </div>
          </div>
        </div>

        <div id="regua-cobranca" className="scroll-mt-28">
          <CollectionAutomationPanel
            pendingAll={pendingAll}
            overdueTotal={overdueNegotiationTotal}
            delinquencyRate={delinquencyRate}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <GanhosMonthlyChart data={chartMonths} />
        <div className="space-y-4">
          <CFOInsights insights={insights} />
          <div id="despesas-operacao" className="scroll-mt-28">
            <ExpenseManager expenses={expenseRows} backendReady={!expensesResult.error} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/80 backdrop-blur-xl">
          <header className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-text-primary">LTV por paciente</h2>
            <span className="text-[10px] uppercase tracking-widest text-text-muted">histórico pago</span>
          </header>
          {topPatients.length === 0 ? (
            <p className="p-5 text-center text-sm text-text-muted">Ainda sem pagamentos no período.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-hairline)]">
              {topPatients.map(([name, amount], i) => {
                const pct = totalPaid > 0 ? (amount / totalPaid) * 100 : 0;
                return (
                  <li key={name} className="px-5 py-3 transition-colors hover:bg-[rgb(var(--color-primary-rgb)/0.035)]">
                    <div className="flex items-center justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-6 w-6 place-items-center rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] text-[10px] font-semibold text-text-muted">#{i + 1}</span>
                        <span className="truncate text-sm text-text-primary">{name}</span>
                      </div>
                      <span className="flex-shrink-0 text-sm font-semibold text-text-primary">R$ {formatBRL(amount)}</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full theme-progress-track">
                      <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--color-primary),rgba(212,245,106,0.55))]" style={{ width: `${Math.max(5, pct)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/80 backdrop-blur-xl">
          <header className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-text-primary">Por tipo de consulta</h2>
            <span className="text-[10px] uppercase tracking-widest text-text-muted">6 meses</span>
          </header>
          {byType.size === 0 ? (
            <p className="p-5 text-center text-sm text-text-muted">Ainda sem pagamentos no período.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-hairline)]">
              {Array.from(byType.entries()).sort((a, b) => b[1] - a[1]).map(([type, amount]) => {
                const pct = totalPaid > 0 ? (amount / totalPaid) * 100 : 0;
                return (
                  <li key={type} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-text-primary">{TYPE_LABEL[type] ?? type}</span>
                      <span className="text-sm font-semibold text-text-primary">
                        R$ {formatBRL(amount)} <span className="text-[10px] font-normal text-text-muted">({pct.toFixed(0)}%)</span>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div id="extrato-cobrancas" className="scroll-mt-28">
        <GanhosPaymentsList payments={currentStatementPayments} latePayments={overdueNegotiationPayments} />
      </div>

      <div className="flex flex-col gap-3 rounded-card border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[var(--material-card)] p-4 text-[11px] text-text-muted md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-2">
          <Landmark size={13} className="mt-0.5 text-brand-primary" />
          <span>Open Finance preparado: o extrato já reserva conciliação por linha e leitura bancária em tempo real.</span>
        </div>
        <Link href="/preferencias/plataforma/connect" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline">
          Preparar conexão <ArrowUpRight size={12} />
        </Link>
      </div>
    </div>
  );
}

type FinanceTone = "revenue" | "expense" | "profit" | "warning" | "risk";

const FINANCE_TONES: Record<FinanceTone, { rgb: string; value: string; border: string }> = {
  revenue: {
    rgb: "var(--color-primary-rgb)",
    value: "text-brand-primary",
    border: "rgb(var(--color-primary-rgb) / 0.35)",
  },
  expense: {
    rgb: "245 90 90",
    value: "text-danger",
    border: "rgb(245 90 90 / 0.26)",
  },
  profit: {
    rgb: "34 211 238",
    value: "text-cyan-300",
    border: "rgb(34 211 238 / 0.26)",
  },
  warning: {
    rgb: "245 135 74",
    value: "text-brand-orange",
    border: "rgb(245 135 74 / 0.28)",
  },
  risk: {
    rgb: "245 135 74",
    value: "text-brand-orange",
    border: "rgb(245 135 74 / 0.34)",
  },
};

type PremiumFinanceIconVariant = "received" | "expenses" | "profit" | "delinquency";

const PREMIUM_FINANCE_ICONS: Record<
  PremiumFinanceIconVariant,
  {
    Icon: LucideIcon;
    baseRgb: string;
    accentRgb: string;
    plateRgb: string;
    symbolRgb: string;
    metalRgb?: string;
  }
> = {
  received: {
    Icon: Banknote,
    baseRgb: "18 78 43",
    accentRgb: "151 255 130",
    plateRgb: "35 108 62",
    symbolRgb: "190 255 168",
  },
  expenses: {
    Icon: ReceiptText,
    baseRgb: "90 30 30",
    accentRgb: "255 103 88",
    plateRgb: "112 41 39",
    symbolRgb: "255 184 128",
  },
  profit: {
    Icon: CircleDollarSign,
    baseRgb: "14 83 88",
    accentRgb: "43 236 215",
    plateRgb: "18 113 118",
    symbolRgb: "28 28 19",
    metalRgb: "224 176 78",
  },
  delinquency: {
    Icon: TrendingDown,
    baseRgb: "105 62 31",
    accentRgb: "255 160 72",
    plateRgb: "128 77 40",
    symbolRgb: "255 220 141",
    metalRgb: "211 156 73",
  },
};

function PremiumFinanceIcon({
  variant,
  active = false,
}: {
  variant: PremiumFinanceIconVariant;
  active?: boolean;
}) {
  const config = PREMIUM_FINANCE_ICONS[variant];
  const Icon = config.Icon;
  const hasMetalPlate = Boolean(config.metalRgb);

  return (
    <span
      aria-hidden="true"
      className="relative isolate grid h-16 w-16 flex-shrink-0 place-items-center overflow-hidden rounded-[1.35rem] border transition-all duration-300 group-hover:rotate-[-3deg] group-hover:scale-105"
      style={{
        borderColor: `rgb(${config.accentRgb} / ${active ? "0.55" : "0.35"})`,
        background: `radial-gradient(circle at 34% 24%, rgb(${config.accentRgb} / 0.24), transparent 34%), linear-gradient(145deg, rgb(${config.baseRgb} / 0.92), rgb(9 10 10 / 0.94) 72%)`,
        boxShadow: `0 0 0 1px rgb(${config.accentRgb} / 0.10), inset 0 1px 0 rgb(255 255 255 / 0.18), inset 0 -18px 35px rgb(0 0 0 / 0.34), 0 18px 55px rgb(${config.accentRgb} / 0.18)`,
      }}
    >
      <span
        className="absolute inset-[4px] rounded-[1.1rem] border"
        style={{
          borderColor: `rgb(${config.accentRgb} / 0.42)`,
          boxShadow: `inset 0 0 18px rgb(${config.accentRgb} / 0.28), 0 0 18px rgb(${config.accentRgb} / 0.22)`,
        }}
      />
      <span
        className="absolute inset-[11px] rounded-[0.9rem] border"
        style={{
          borderColor: `rgb(${config.accentRgb} / 0.22)`,
          background: `radial-gradient(circle at 42% 28%, rgb(255 255 255 / 0.10), transparent 34%), linear-gradient(145deg, rgb(${config.plateRgb} / 0.72), rgb(7 8 8 / 0.78))`,
          boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.14), inset 0 -10px 18px rgb(0 0 0 / 0.28)",
        }}
      />
      <span
        className="absolute inset-0 opacity-[0.13]"
        style={{ backgroundImage: "linear-gradient(115deg, transparent 0%, rgba(255,255,255,0.55) 46%, transparent 54%)" }}
      />
      {hasMetalPlate && (
        <span
          className="absolute inset-[17px] rounded-xl border"
          style={{
            borderColor: `rgb(${config.metalRgb} / 0.50)`,
            background: `radial-gradient(circle at 35% 22%, rgb(255 235 173 / 0.94), rgb(${config.metalRgb} / 0.92) 45%, rgb(75 47 18 / 0.94))`,
            boxShadow: `inset 0 1px 0 rgb(255 255 255 / 0.34), inset 0 -8px 14px rgb(0 0 0 / 0.28), 0 0 18px rgb(${config.metalRgb} / 0.22)`,
          }}
        />
      )}
      <Icon
        size={hasMetalPlate ? 25 : 28}
        strokeWidth={2.3}
        className="relative"
        style={{
          color: `rgb(${config.symbolRgb})`,
          filter: `drop-shadow(0 0 7px rgb(${config.accentRgb} / 0.72))`,
        }}
      />
    </span>
  );
}

function FinanceMetricCard({
  title,
  iconVariant,
  value,
  prefix = "",
  suffix = "",
  tone,
  subtitle,
  href,
  active = false,
  cta,
  children,
}: {
  title: string;
  iconVariant: PremiumFinanceIconVariant;
  value: number;
  prefix?: string;
  suffix?: string;
  tone: FinanceTone;
  subtitle: string;
  href?: string;
  active?: boolean;
  cta?: string;
  children?: ReactNode;
}) {
  const palette = FINANCE_TONES[tone];
  const className = `group relative block min-h-[230px] overflow-hidden rounded-card border p-5 shadow-[var(--shadow-elevated)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:scale-[1.012] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--color-primary-rgb)/0.55)] ${
    active ? "ring-1 ring-[rgb(var(--color-primary-rgb)/0.55)]" : ""
  }`;
  const style = {
    borderColor: active ? `rgb(${palette.rgb} / 0.58)` : palette.border,
    background: `radial-gradient(circle at 22% 0%, rgb(${palette.rgb} / ${active ? "0.22" : "0.16"}), transparent 42%), var(--theme-premium-card-bg)`,
  };

  const content = (
    <>
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full opacity-0 blur-3xl transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `rgb(${palette.rgb} / 0.18)` }}
      />
      <div className="relative flex h-full flex-col">
        <div className="mb-5 flex items-start justify-between gap-3">
          <PremiumFinanceIcon variant={iconVariant} active={active} />
          <span className="grid h-8 w-8 place-items-center rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] text-text-muted transition-all duration-300 group-hover:border-[var(--color-border-mid)] group-hover:text-text-primary">
            <ArrowUpRight size={14} />
          </span>
        </div>

        <div className="mb-5">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-text-muted">{title}</p>
          <p className="font-syne text-4xl font-extrabold leading-none text-text-primary">
            <span className={palette.value}>
              <CountUp value={value} prefix={prefix} suffix={suffix} durationMs={650} />
            </span>
          </p>
          <p className="mt-2 text-xs text-text-muted">{subtitle}</p>
          {cta && (
            <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-text-primary transition-all group-hover:border-[rgb(var(--color-primary-rgb)/0.28)] group-hover:text-brand-primary">
              {cta}
              <ArrowUpRight size={11} />
            </span>
          )}
        </div>

        <div className="mt-auto">{children}</div>
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} aria-label={`Abrir detalhe financeiro: ${title}`} className={className} style={style}>
        {content}
      </Link>
    );
  }

  return (
    <article className={className} style={style}>
      {content}
    </article>
  );
}

function FinanceDrilldownPanel({
  activeView,
  paidThisMonth,
  pendingThisMonth,
  thisMonthCount,
  paidCount,
  avgTicket,
  operatingExpenses,
  activeExpenses,
  estimatedTaxes,
  platformCommissionThisMonth,
  netProfitThisMonth,
  profitMargin,
  totalPaid,
  totalNet,
  pendingAll,
  overdueTotal,
  delinquencyRate,
  payments,
  latePayments,
  topPatients,
}: {
  activeView: FinanceDrilldownKey;
  paidThisMonth: number;
  pendingThisMonth: number;
  thisMonthCount: number;
  paidCount: number;
  avgTicket: number;
  operatingExpenses: number;
  activeExpenses: ExpenseRow[];
  estimatedTaxes: number;
  platformCommissionThisMonth: number;
  netProfitThisMonth: number;
  profitMargin: number;
  totalPaid: number;
  totalNet: number;
  pendingAll: number;
  overdueTotal: number;
  delinquencyRate: number;
  payments: PaymentRow[];
  latePayments: PaymentRow[];
  topPatients: Array<[string, number]>;
}) {
  const netCosts = operatingExpenses + estimatedTaxes + platformCommissionThisMonth;
  const detail: {
    eyebrow: string;
    title: string;
    subtitle: string;
    actionHref: string;
    actionLabel: string;
    stats: Array<{ label: string; value: string; hint: string; icon: LucideIcon; tone: FinanceTone }>;
    rows: Array<{ id: string; title: string; description: string; meta: string; amount?: string; tone: FinanceTone }>;
    insight: string;
  } = (() => {
    if (activeView === "despesas") {
      const rows = activeExpenses.slice(0, 5).map((expense) => ({
        id: expense.id,
        title: expense.name,
        description: `${CATEGORY_LABEL[expense.category] ?? expense.category} · ${expense.recurrence}`,
        meta: new Date(`${expense.expense_date}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }),
        amount: `R$ ${formatBRL(expense.amount)}`,
        tone: "expense" as FinanceTone,
      }));

      return {
        eyebrow: "Custos e margem",
        title: "Despesas do mês com impacto no lucro",
        subtitle: "Tudo que reduz margem aparece aqui antes de fechar o resultado do período.",
        actionHref: "#despesas-operacao",
        actionLabel: "Lançar ou revisar custos",
        stats: [
          { label: "Operacionais", value: `R$ ${formatBRL(operatingExpenses)}`, hint: `${activeExpenses.length} item(ns) ativos`, icon: ReceiptText, tone: "expense" },
          { label: "Impostos", value: `R$ ${formatBRL(estimatedTaxes)}`, hint: "registrado ou estimado", icon: Landmark, tone: "warning" },
          { label: "Comissão Apexy", value: `R$ ${formatBRL(platformCommissionThisMonth)}`, hint: `${(COMMISSION_RATE * 100).toFixed(0)}% sobre recebidos`, icon: Percent, tone: "warning" },
          { label: "Total de saída", value: `R$ ${formatBRL(netCosts)}`, hint: "custos + impostos + comissão", icon: TrendingDown, tone: "risk" },
        ],
        rows: rows.length > 0
          ? rows
          : [{
              id: "empty-expenses",
              title: "Sem despesas lançadas no mês",
              description: "Cadastre aluguel, software, equipe, marketing e impostos para o lucro ficar real.",
              meta: "Ação recomendada",
              tone: "warning",
            }],
        insight: "Dor do especialista: vender bem e não saber quanto realmente sobrou. Esta visão transforma custo invisível em decisão de margem.",
      };
    }

    if (activeView === "lucro") {
      const rows = [
        {
          id: "gross",
          title: "Receita recebida no mês",
          description: "Pagamentos confirmados que entraram no caixa.",
          meta: "Entrada",
          amount: `R$ ${formatBRL(paidThisMonth)}`,
          tone: "revenue" as FinanceTone,
        },
        {
          id: "costs",
          title: "Custos, impostos e comissão",
          description: "Tudo que precisa sair antes de considerar lucro.",
          meta: "Saída",
          amount: `- R$ ${formatBRL(netCosts)}`,
          tone: "expense" as FinanceTone,
        },
        {
          id: "net",
          title: "Lucro líquido estimado",
          description: "Resultado final do mês até este momento.",
          meta: `${profitMargin.toFixed(0)}% margem`,
          amount: `${netProfitThisMonth < 0 ? "- " : ""}R$ ${formatBRL(Math.abs(netProfitThisMonth))}`,
          tone: netProfitThisMonth >= 0 ? "profit" as FinanceTone : "risk" as FinanceTone,
        },
        ...topPatients.slice(0, 2).map(([name, amount], index) => ({
          id: `top-${name}`,
          title: `${index + 1}. ${name}`,
          description: "Paciente com maior contribuição no histórico recente.",
          meta: "LTV",
          amount: `R$ ${formatBRL(amount)}`,
          tone: "profit" as FinanceTone,
        })),
      ];

      return {
        eyebrow: "Resultado real",
        title: "Lucro líquido explicado sem planilha externa",
        subtitle: "Mostra a ponte entre faturamento, custos, comissão da plataforma e margem final.",
        actionHref: "#extrato-cobrancas",
        actionLabel: "Abrir extrato base",
        stats: [
          { label: "Recebido", value: `R$ ${formatBRL(paidThisMonth)}`, hint: "mês atual", icon: Banknote, tone: "revenue" },
          { label: "Saídas", value: `R$ ${formatBRL(netCosts)}`, hint: "custos totais", icon: ReceiptText, tone: "expense" },
          { label: "Lucro", value: `${netProfitThisMonth < 0 ? "- " : ""}R$ ${formatBRL(Math.abs(netProfitThisMonth))}`, hint: `${profitMargin.toFixed(0)}% margem`, icon: CircleDollarSign, tone: netProfitThisMonth >= 0 ? "profit" : "risk" },
          { label: "Líquido 6m", value: `R$ ${formatBRL(totalNet)}`, hint: `bruto R$ ${formatBRL(totalPaid)}`, icon: Gauge, tone: "profit" },
        ],
        rows,
        insight: "Dor do usuário: saber se está crescendo com lucro, não só com faturamento. Esta visão separa vaidade financeira de resultado operacional.",
      };
    }

    if (activeView === "inadimplencia") {
      const rows = latePayments.slice(0, 5).map((payment) => ({
        id: payment.id,
        title: payment.patient_name,
        description: PAYMENT_TYPE_LABEL[payment.appointment_type ?? ""] ?? payment.appointment_type ?? "Consulta",
        meta: `${daysSince(payment.appointment_date ?? payment.created_at, new Date())} dias`,
        amount: `R$ ${formatBRL(payment.amount)}`,
        tone: "risk" as FinanceTone,
      }));

      return {
        eyebrow: "Cobrança inteligente",
        title: "Inadimplência pronta para recuperação",
        subtitle: "Agrupa atrasos e negociações para o especialista agir sem bagunçar o extrato principal.",
        actionHref: "#regua-cobranca",
        actionLabel: "Abrir régua de cobrança",
        stats: [
          { label: "Em atraso", value: `R$ ${formatBRL(overdueTotal)}`, hint: `${latePayments.length} cobrança(s)`, icon: TrendingDown, tone: "risk" },
          { label: "A receber", value: `R$ ${formatBRL(pendingAll)}`, hint: "pendente total", icon: Gauge, tone: "warning" },
          { label: "Risco", value: `${delinquencyRate.toFixed(0)}%`, hint: "sobre caixa + pendências", icon: Percent, tone: "risk" },
          { label: "Ação", value: latePayments.length > 0 ? "Ativar" : "Limpo", hint: "régua automática", icon: BellRing, tone: latePayments.length > 0 ? "warning" : "profit" },
        ],
        rows: rows.length > 0
          ? rows
          : [{
              id: "empty-delinquency",
              title: "Sem atrasos críticos no momento",
              description: "A régua continua pronta para lembretes antes e depois do vencimento.",
              meta: "Tudo limpo",
              tone: "profit",
            }],
        insight: "Dor do especialista: cobrar sem parecer invasivo. A régua automatiza lembretes e preserva relacionamento com paciente.",
      };
    }

    const rows = payments.slice(0, 5).map((payment) => ({
      id: payment.id,
      title: payment.patient_name,
      description: PAYMENT_TYPE_LABEL[payment.appointment_type ?? ""] ?? payment.appointment_type ?? "Consulta",
      meta: payment.paid_at
        ? new Date(payment.paid_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
        : payment.status,
      amount: `R$ ${formatBRL(payment.amount)}`,
      tone: payment.status === "paid" ? "revenue" as FinanceTone : "warning" as FinanceTone,
    }));

    return {
      eyebrow: "Caixa do mês",
      title: "Recebimentos com rastreio até o extrato",
      subtitle: "Mostra o que entrou, o que ainda está pendente e quais cobranças sustentam o número principal.",
      actionHref: "#extrato-cobrancas",
      actionLabel: "Abrir extrato de cobranças",
      stats: [
        { label: "Recebido", value: `R$ ${formatBRL(paidThisMonth)}`, hint: "confirmado no mês", icon: Banknote, tone: "revenue" },
        { label: "Pendente", value: `R$ ${formatBRL(pendingThisMonth)}`, hint: "a confirmar", icon: Clock3, tone: "warning" },
        { label: "Ticket médio", value: `R$ ${formatBRL(avgTicket)}`, hint: `${paidCount} pagamento(s)`, icon: Gauge, tone: "profit" },
        { label: "Cobranças", value: String(thisMonthCount), hint: "criadas no período", icon: ReceiptText, tone: "revenue" },
      ],
      rows: rows.length > 0
        ? rows
        : [{
            id: "empty-revenue",
            title: "Sem cobranças recentes no extrato",
            description: "Quando houver pagamentos ou pendências, eles aparecerão aqui com status e paciente.",
            meta: "Aguardando dados",
            tone: "warning",
          }],
      insight: "Dor do especialista: entender rapidamente se o mês está pago, pendente ou travado. Esta visão transforma o card em conciliação prática.",
    };
  })();

  const ActiveIcon = FINANCE_DRILLDOWN_ICON[activeView];

  return (
    <section
      id="detalhe-financeiro"
      className="scroll-mt-28 overflow-hidden rounded-card theme-accent-panel"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="border-b border-[var(--color-border)] bg-[var(--theme-subpanel-bg)] p-4 lg:border-b-0 lg:border-r">
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-primary">Painel acionável</p>
            <h2 className="mt-1 font-syne text-xl font-bold text-text-primary">Destino dos cards</h2>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Cada indicador abre uma visão de decisão, não apenas um número solto.
            </p>
          </div>

          <nav className="grid gap-2" aria-label="Visões financeiras">
            {FINANCE_DRILLDOWN_KEYS.map((key) => {
              const Icon = FINANCE_DRILLDOWN_ICON[key];
              const active = activeView === key;
              return (
                <Link
                  key={key}
                  href={`/ganhos?visao=${key}#detalhe-financeiro`}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-all hover:-translate-y-0.5 ${
                    active
                      ? "border-[rgb(var(--color-primary-rgb)/0.35)] bg-[rgb(var(--color-primary-rgb)/0.13)] text-brand-primary"
                      : "border-[var(--theme-border-soft)] bg-[var(--material-control)] text-text-muted hover:border-[var(--color-border-mid)] hover:text-text-primary"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon size={15} />
                    <span className="truncate">{FINANCE_DRILLDOWN_LABEL[key]}</span>
                  </span>
                  <ArrowUpRight size={12} />
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="p-4 md:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-brand-primary">
                <ActiveIcon size={13} />
                {detail.eyebrow}
              </div>
              <h2 className="font-syne text-2xl font-bold text-text-primary">{detail.title}</h2>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-text-muted">{detail.subtitle}</p>
            </div>
            <a
              href={detail.actionHref}
              className="inline-flex w-fit flex-shrink-0 items-center gap-1.5 rounded-input bg-brand-primary px-3 py-2 text-xs font-bold text-on-primary transition-all hover:-translate-y-0.5"
            >
              {detail.actionLabel}
              <ArrowUpRight size={12} />
            </a>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {detail.stats.map((stat) => (
              <FinanceDetailStat key={stat.label} {...stat} />
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="overflow-hidden rounded-2xl theme-subpanel">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Linhas relacionadas</p>
                <span className="rounded-full border border-[var(--theme-border-soft)] px-2 py-0.5 text-[10px] text-text-muted">{detail.rows.length}</span>
              </div>
              <ul className="divide-y divide-[var(--color-border)]">
                {detail.rows.map((row) => (
                  <FinanceDetailRow key={row.id} {...row} />
                ))}
              </ul>
            </div>

            <aside className="rounded-2xl border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[rgb(var(--color-primary-rgb)/0.06)] p-4">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-brand-primary">Por que existe</p>
              <p className="text-sm leading-relaxed text-text-primary">{detail.insight}</p>
              <div className="mt-4 rounded-xl theme-subpanel p-3 text-[11px] leading-relaxed text-text-muted">
                O card continua no topo como resumo, mas este bloco mostra diagnóstico, origem do valor e próxima ação.
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}

function FinanceDetailStat({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone: FinanceTone;
}) {
  const palette = FINANCE_TONES[tone];

  return (
    <div className="rounded-2xl theme-subpanel p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted">{label}</p>
        <span
          className="grid h-8 w-8 place-items-center rounded-xl border"
          style={{ borderColor: `rgb(${palette.rgb} / 0.24)`, background: `rgb(${palette.rgb} / 0.10)` }}
        >
          <Icon size={14} className={palette.value} />
        </span>
      </div>
      <p className={`font-syne text-xl font-bold ${palette.value}`}>{value}</p>
      <p className="mt-1 text-[11px] text-text-muted">{hint}</p>
    </div>
  );
}

function FinanceDetailRow({
  title,
  description,
  meta,
  amount,
  tone,
}: {
  title: string;
  description: string;
  meta: string;
  amount?: string;
  tone: FinanceTone;
}) {
  const palette = FINANCE_TONES[tone];

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--theme-hover-fill)]">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: `rgb(${palette.rgb} / 0.85)` }} />
          <p className="truncate text-sm font-semibold text-text-primary">{title}</p>
        </div>
        <p className="mt-1 truncate text-xs text-text-muted">{description}</p>
      </div>
      <div className="flex-shrink-0 text-right">
        {amount && <p className={`text-sm font-bold ${palette.value}`}>{amount}</p>}
        <p className="text-[10px] uppercase tracking-widest text-text-muted">{meta}</p>
      </div>
    </li>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-semibold uppercase tracking-widest text-text-muted">{label}</p>
      <p className="mt-1 truncate text-sm font-bold text-text-primary">{value}</p>
    </div>
  );
}

function SubscriptionMetric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl theme-subpanel p-4">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{label}</p>
      <p className="mt-2 font-syne text-2xl font-bold text-text-primary">{value}</p>
      <p className="mt-1 text-[11px] text-text-muted">{hint}</p>
    </div>
  );
}

function BankSyncPill() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[rgb(var(--color-primary-rgb)/0.20)] bg-[rgb(var(--color-primary-rgb)/0.07)] px-3 py-2 text-xs font-semibold text-text-primary shadow-[0_16px_50px_rgb(var(--color-primary-rgb)/0.08)]">
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-primary opacity-40" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-primary" />
      </span>
      <Landmark size={13} className="text-brand-primary" />
      Banco Central:
      <span className="text-brand-primary">Pronto para conexão</span>
    </div>
  );
}

function ApexyBalancePanel({
  availableCents,
  scheduledCents,
  processingCents,
  paidCents,
  minimumCents,
  nextPayoutISO,
  hasPixKey,
  autoEnabled,
  failedCount,
}: {
  availableCents: number;
  scheduledCents: number;
  processingCents: number;
  paidCents: number;
  minimumCents: number;
  nextPayoutISO: string;
  hasPixKey: boolean;
  autoEnabled: boolean;
  failedCount: number;
}) {
  const ready = hasPixKey && autoEnabled;
  const nextDate = new Date(nextPayoutISO);
  const nextDateLabel = Number.isNaN(nextDate.getTime())
    ? "proximo ciclo"
    : nextDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  const statusLabel = !hasPixKey
    ? "PIX pendente"
    : autoEnabled
    ? "Automatico ativo"
    : "Automatico pausado";
  const ctaLabel = !hasPixKey
    ? "Configurar PIX"
    : autoEnabled
    ? "Ajustar regra"
    : "Fazer repasse automatico";
  const balanceHint = !hasPixKey
    ? "Cadastre seu PIX para liberar o ciclo automatico."
    : !autoEnabled
    ? "Saldo preservado ate voce ativar o repasse automatico."
    : availableCents < minimumCents
    ? `Acumula ate o minimo de R$ ${formatCents(minimumCents)}.`
    : `Elegivel para o ciclo de ${nextDateLabel}.`;

  const steps = [
    { icon: Wallet, label: "Carteira Apexy", detail: "Sua parte entra no saldo interno assim que o pagamento do paciente e confirmado." },
    { icon: Repeat2, label: "Consolidacao", detail: "O lote soma ganhos, valida PIX, minimo e pendencias antes de criar o repasse." },
    { icon: CheckCircle2, label: "PIX automatico", detail: "A Apexy envia no ciclo programado. O especialista nao precisa abrir pedido manual." },
  ];

  return (
    <section className="relative overflow-hidden rounded-card theme-accent-panel p-5">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[rgb(var(--color-primary-rgb)/0.12)] blur-3xl" />
      <div className="relative grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-brand-primary">
                <Wallet size={13} />
                Saldo dentro da Apexy
              </div>
              <h2 className="font-syne text-2xl font-bold text-text-primary">Carteira do especialista</h2>
              <p className="mt-1 max-w-2xl text-sm text-text-muted">
                Modelo hibrido: saldo sempre visivel, split automatico da Apexy e repasse por PIX no ciclo certo.
              </p>
            </div>
            <span
              className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest ${
                ready
                  ? "border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.10)] text-brand-primary"
                  : "border-brand-orange/30 bg-brand-orange/10 text-brand-orange"
              }`}
            >
              <Clock3 size={12} />
              {statusLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="rounded-2xl theme-subpanel-strong p-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Saldo Apexy</p>
              <p className="mt-3 font-syne text-4xl font-extrabold leading-none text-brand-primary">
                R$ {formatCents(availableCents)}
              </p>
              <p className="mt-2 text-xs text-text-muted">{balanceHint}</p>
            </div>
            <ApexyWalletStat label="Agendado" value={`R$ ${formatCents(scheduledCents)}`} hint={`Proximo: ${nextDateLabel}`} />
            <ApexyWalletStat label="Processando" value={`R$ ${formatCents(processingCents)}`} hint="PIX em esteira operacional" />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            <ApexyWalletStat label="Minimo configurado" value={`R$ ${formatCents(minimumCents)}`} hint="Abaixo disso acumula" />
            <ApexyWalletStat label="Recebido recente" value={`R$ ${formatCents(paidCents)}`} hint="Ultimos repasses pagos" />
            <ApexyWalletStat label="Saque manual" value="Desligado" hint="Tudo por repasse automatico" />
          </div>

          {failedCount > 0 && (
            <div className="mt-3 rounded-2xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              {failedCount} repasse(s) recente(s) falharam. Revise PIX e suporte financeiro antes do proximo ciclo.
            </div>
          )}
        </div>

        <aside className="rounded-2xl theme-subpanel-strong p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Regra do repasse</p>
              <h3 className="mt-1 font-syne text-lg font-bold text-text-primary">Automatico, previsivel e auditavel</h3>
            </div>
            <Link
              href="/preferencias/negocio/recebimentos"
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-input bg-brand-primary px-3 py-2 text-[11px] font-bold text-on-primary transition-all hover:-translate-y-0.5"
            >
              {ctaLabel}
              <ArrowUpRight size={12} />
            </Link>
          </div>

          <div className="space-y-2">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="flex gap-3 rounded-2xl theme-subpanel p-3">
                  <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[rgb(var(--color-primary-rgb)/0.09)] text-brand-primary">
                    <Icon size={15} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-text-primary">{step.label}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-text-muted">{step.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}

function ApexyWalletStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl theme-subpanel p-4">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">{label}</p>
      <p className="mt-2 font-syne text-xl font-bold text-text-primary">{value}</p>
      <p className="mt-1 text-[11px] text-text-muted">{hint}</p>
    </div>
  );
}

function CollectionAutomationPanel({
  pendingAll,
  overdueTotal,
  delinquencyRate,
}: {
  pendingAll: number;
  overdueTotal: number;
  delinquencyRate: number;
}) {
  const steps = [
    { label: "3 dias antes", detail: "Pix/Boleto por WhatsApp e e-mail", icon: BellRing },
    { label: "No vencimento", detail: "Lembrete educado com link de pagamento", icon: MessageCircle },
    { label: "2 dias depois", detail: "Reativação automática sem pressão", icon: Mail },
  ];

  return (
    <section className="relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/80 p-5 backdrop-blur-xl">
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand-orange/10 blur-3xl" />
      <div className="relative">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-brand-orange">
              <ShieldCheck size={12} />
              Régua de cobrança
            </div>
            <h2 className="font-syne text-xl font-bold text-text-primary">Lembretes dinâmicos</h2>
          </div>
          <div className="rounded-full border border-brand-orange/25 bg-brand-orange/10 px-2.5 py-1 text-[10px] font-bold text-brand-orange">
            Ativa
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl theme-subpanel p-3">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-text-muted">
              <Gauge size={11} /> A receber
            </p>
            <p className="mt-1 font-syne text-xl font-bold text-text-primary">R$ {formatBRL(pendingAll)}</p>
          </div>
          <div className="rounded-2xl theme-subpanel p-3">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-text-muted">
              <Percent size={11} /> Risco
            </p>
            <p className="mt-1 font-syne text-xl font-bold text-brand-orange">{delinquencyRate.toFixed(0)}%</p>
          </div>
        </div>

        <div className="space-y-2">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.label} className="group flex items-center gap-3 rounded-2xl theme-subpanel p-3 transition-all hover:-translate-y-0.5 hover:border-brand-orange/30 hover:bg-brand-orange/5">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-brand-orange/20 bg-brand-orange/10 text-brand-orange">
                  <Icon size={15} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary">{step.label}</p>
                  <p className="truncate text-[11px] text-text-muted">{step.detail}</p>
                </div>
                <span className="ml-auto h-2 w-2 rounded-full bg-brand-primary shadow-[0_0_14px_rgb(var(--color-primary-rgb)/0.6)]" />
              </div>
            );
          })}
        </div>

        {overdueTotal > 0 && (
          <div className="mt-4 rounded-2xl border border-brand-orange/25 bg-brand-orange/10 p-3 text-xs text-brand-orange">
            R$ {formatBRL(overdueTotal)} agrupados em atraso/negociação para não poluir o extrato do mês.
          </div>
        )}
      </div>
    </section>
  );
}

function ExpenseManager({ expenses, backendReady }: { expenses: ExpenseRow[]; backendReady: boolean }) {
  return (
    <section className="overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/80 p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-danger">
            <ReceiptText size={12} />
            Custos da operação
          </div>
          <h2 className="font-syne text-lg font-bold text-text-primary">Despesas e impostos</h2>
          <p className="mt-1 text-xs text-text-muted">Lance saídas fixas ou variáveis para fechar o lucro líquido real.</p>
        </div>
      </div>

      <form action={createFinanceExpenseAction} className="grid grid-cols-1 gap-2">
        <input
          name="name"
          required
          minLength={2}
          maxLength={120}
          placeholder="Ex: Assinatura Zoom"
          className="rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted/60 focus:border-[rgb(var(--color-primary-rgb)/0.45)]"
        />
        <div className="grid grid-cols-[1fr_1fr] gap-2">
          <select
            name="category"
            className="rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-xs text-text-primary outline-none focus:border-[rgb(var(--color-primary-rgb)/0.45)]"
            defaultValue="operacao"
          >
            <option value="operacao">Operação</option>
            <option value="software">Software</option>
            <option value="marketing">Marketing</option>
            <option value="impostos">Impostos</option>
            <option value="equipe">Equipe</option>
            <option value="equipamentos">Equipamentos</option>
            <option value="outros">Outros</option>
          </select>
          <select
            name="recurrence"
            className="rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-xs text-text-primary outline-none focus:border-[rgb(var(--color-primary-rgb)/0.45)]"
            defaultValue="mensal"
          >
            <option value="avulsa">Avulsa</option>
            <option value="mensal">Mensal</option>
            <option value="anual">Anual</option>
          </select>
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <input
            name="amount"
            required
            type="number"
            min={0}
            step="0.01"
            placeholder="Valor"
            className="rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none placeholder:text-text-muted/60 focus:border-[rgb(var(--color-primary-rgb)/0.45)]"
          />
          <input name="expense_date" type="hidden" value={new Date().toISOString().slice(0, 10)} />
          <button
            type="submit"
            disabled={!backendReady}
            className="rounded-input bg-brand-primary px-4 py-2 text-xs font-bold text-on-primary transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Adicionar
          </button>
        </div>
      </form>

      <div className="mt-4 space-y-2 border-t border-[var(--color-border)] pt-4">
        {expenses.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--theme-border-soft)] bg-[var(--theme-subpanel-bg)] p-3 text-xs text-text-muted">
            Nenhuma despesa lançada neste mês.
          </p>
        ) : (
          expenses.slice(0, 4).map((expense) => (
            <div key={expense.id} className="flex items-center justify-between gap-3 rounded-2xl theme-subpanel px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-text-primary">{expense.name}</p>
                <p className="text-[10px] text-text-muted">{CATEGORY_LABEL[expense.category] ?? expense.category} · {expense.recurrence}</p>
              </div>
              <span className="text-xs font-bold text-text-primary">R$ {formatBRL(expense.amount)}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
