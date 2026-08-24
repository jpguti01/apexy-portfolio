"use client";

import { useMemo, useState } from "react";
import { CircleAlert, Download, Filter, Landmark, Search, X } from "lucide-react";

export type PaymentRow = {
  id: string; amount: number; status: string;
  created_at: string; paid_at: string | null;
  patient_name: string; appointment_type: string | null; appointment_date: string | null;
};

interface Props {
  payments: PaymentRow[];
  latePayments?: PaymentRow[];
}
type StatusFilter = "all" | "paid" | "pending" | "overdue" | "cancelled";

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  paid: { label: "Pago", className: "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-20" },
  pending: { label: "Pendente", className: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/20" },
  overdue: { label: "Atrasado", className: "bg-danger/10 text-danger border-danger/20" },
  cancelled: { label: "Cancelado", className: "bg-[var(--material-control)] text-text-muted border-[var(--color-border)]" },
};

const TYPE_LABEL: Record<string, string> = {
  primeira_consulta: "1ª consulta", retorno: "Retorno", reagendamento: "Reagendamento",
};

function formatBRL(v: number): string { return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function formatDate(iso: string): string { return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }); }

function toCsv(payments: PaymentRow[]): string {
  const header = "data_criacao,data_pagamento,paciente,tipo_consulta,valor,status";
  const lines = payments.map((p) => [
    new Date(p.created_at).toISOString(),
    p.paid_at ? new Date(p.paid_at).toISOString() : "",
    `"${p.patient_name.replace(/"/g, '""')}"`,
    TYPE_LABEL[p.appointment_type ?? ""] ?? p.appointment_type ?? "",
    p.amount.toFixed(2),
    p.status,
  ].join(","));
  return [header, ...lines].join("\n");
}

function download(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function GanhosPaymentsList({ payments, latePayments = [] }: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((p) => {
      if (status !== "all" && p.status !== status) return false;
      if (q) {
        const hay = `${p.patient_name} ${p.appointment_type ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payments, query, status]);

  const totals = useMemo(() => ({
    paid: filtered.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0),
    pending: filtered.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0),
    count: filtered.length,
  }), [filtered]);
  const lateTotals = useMemo(() => ({
    amount: latePayments.reduce((s, p) => s + p.amount, 0),
    count: latePayments.length,
  }), [latePayments]);

  const allChips: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: "all", label: "Todos", count: payments.length },
    { id: "paid", label: "Pagos", count: payments.filter((p) => p.status === "paid").length },
    { id: "pending", label: "Pendentes", count: payments.filter((p) => p.status === "pending").length },
    { id: "overdue", label: "Atrasados", count: payments.filter((p) => p.status === "overdue").length },
    { id: "cancelled", label: "Cancelados", count: payments.filter((p) => p.status === "cancelled").length },
  ];
  const statusChips = allChips.filter((c) => c.id === "all" || c.count > 0);

  return (
    <section className="overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/80 backdrop-blur-xl">
      <header className="px-5 py-4 border-b border-[var(--color-border)] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">Extrato de cobranças</h2>
          <p className="text-[11px] text-text-muted mt-0.5">
            {totals.count} {totals.count === 1 ? "item" : "itens"} atuais · R$ {formatBRL(totals.paid)} recebido
            {totals.pending > 0 && ` · R$ ${formatBRL(totals.pending)} pendente recente`}
          </p>
        </div>
        <button onClick={() => download(`extrato-${new Date().toISOString().split("T")[0]}.csv`, toCsv(filtered))} disabled={filtered.length === 0} className="inline-flex items-center gap-1.5 text-xs font-medium bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary hover:bg-[var(--material-active)] rounded-input px-3 py-1.5 transition-colors disabled:opacity-40">
          <Download size={12} />Exportar CSV
        </button>
      </header>

      <div className="px-5 py-3 border-b border-[var(--color-border)] space-y-2.5">
        <div className="relative max-w-md">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por paciente…" className="w-full bg-background border border-[var(--color-border)] rounded-input pl-9 pr-8 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
          {query && <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary"><X size={12} /></button>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Filter size={11} className="text-text-muted self-center mr-1" />
          {statusChips.map((chip) => {
            const active = status === chip.id;
            return (
              <button key={chip.id} onClick={() => setStatus(chip.id)} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${active ? "bg-brand-primary text-on-primary" : "bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary"}`}>
                {chip.label}
                <span className={`text-[9px] rounded-full px-1 py-0.5 ${active ? "bg-white/15" : "bg-[var(--material-control)]"}`}>{chip.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {lateTotals.count > 0 && (
        <div className="mx-5 mb-4 mt-4 rounded-2xl border border-brand-orange/25 bg-brand-orange/10 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-2xl border border-brand-orange/25 bg-brand-orange/10 text-brand-orange">
                <CircleAlert size={17} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-text-primary">Em atraso / negociação</h3>
                <p className="mt-0.5 text-xs text-text-muted">
                  {lateTotals.count} cobrança(s) acima de 30 dias agrupadas para não poluir o extrato atual.
                </p>
              </div>
            </div>
            <div className="text-left md:text-right">
              <p className="font-syne text-2xl font-bold text-brand-orange">R$ {formatBRL(lateTotals.amount)}</p>
              <p className="text-[10px] uppercase tracking-widest text-text-muted">prioridade de recuperação</p>
            </div>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            {latePayments.slice(0, 3).map((p) => (
              <div key={p.id} className="rounded-xl theme-subpanel px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-text-primary">{p.patient_name}</span>
                  <span className="text-brand-orange">R$ {formatBRL(p.amount)}</span>
                </div>
                <p className="mt-1 text-[10px] text-text-muted">{formatDate(p.created_at)} · negociação</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="p-10 text-center"><p className="text-sm text-text-muted">Nenhuma cobrança para os filtros atuais.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-widest text-text-muted border-b border-[var(--color-border)]">
                <th className="text-left px-5 py-2 font-semibold">Data</th>
                <th className="text-left px-5 py-2 font-semibold">Paciente</th>
                <th className="text-left px-5 py-2 font-semibold">Tipo</th>
                <th className="text-right px-5 py-2 font-semibold">Valor</th>
                <th className="text-right px-5 py-2 font-semibold">Status</th>
                <th className="text-right px-5 py-2 font-semibold">Banco</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-hairline)]">
              {filtered.map((p) => {
                const s = STATUS_STYLE[p.status] ?? { label: p.status, className: "bg-[var(--material-control)] text-text-muted border-[var(--color-border)]" };
                return (
                  <tr key={p.id} className="hover:bg-[var(--material-card)] transition-colors">
                    <td className="px-5 py-2.5 text-xs text-text-muted whitespace-nowrap">{formatDate(p.paid_at ?? p.created_at)}</td>
                    <td className="px-5 py-2.5 text-text-primary">{p.patient_name}</td>
                    <td className="px-5 py-2.5 text-xs text-text-muted">{TYPE_LABEL[p.appointment_type ?? ""] ?? p.appointment_type ?? "—"}</td>
                    <td className="px-5 py-2.5 text-right text-text-primary font-medium whitespace-nowrap">R$ {formatBRL(p.amount)}</td>
                    <td className="px-5 py-2.5 text-right">
                      <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border ${s.className}`}>{s.label}</span>
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-full border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[rgb(var(--color-primary-rgb)/0.06)] px-2.5 py-1 text-[10px] font-semibold text-brand-primary transition-all hover:-translate-y-0.5 hover:border-[rgb(var(--color-primary-rgb)/0.34)]"
                      >
                        <Landmark size={11} />
                        Conciliar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
