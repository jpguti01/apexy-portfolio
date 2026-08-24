import { createClient } from "@/lib/supabase/server";
import { getDemoIds, pgInList } from "@/lib/admin/demo-filter";

const statusColors: Record<string, string> = {
  pending: "text-yellow-400 bg-yellow-400/10",
  paid: "text-brand-teal bg-brand-teal/10",
  overdue: "text-orange-400 bg-orange-400/10",
  cancelled: "text-danger bg-danger/10",
};

const statusLabel: Record<string, string> = {
  pending: "Pendente",
  paid: "Pago",
  overdue: "Vencido",
  cancelled: "Cancelado",
};

export default async function FinanceiroPage() {
  const supabase = await createClient();
  const demo = await getDemoIds(supabase);
  const demoDoctorList = pgInList(demo.doctorIds);

  // Identifica appointments demo pra excluir os payments correspondentes.
  // 2-step query (em vez de filtrar JS post-hoc) evita trafegar dados demo.
  let demoApptIds: string[] = [];
  if (demoDoctorList) {
    const { data: demoAppts } = await supabase
      .from("appointments")
      .select("id")
      .in("doctor_id", demo.doctorIds);
    demoApptIds = (demoAppts ?? []).map((a) => a.id);
  }

  let paymentsQuery = supabase
    .from("payments")
    .select(
      `
      id, amount, status, paid_at, created_at, abacatepay_link,
      appointments!payments_appointment_id_fkey (
        type,
        patients!appointments_patient_id_fkey (
          profiles!patients_profile_id_fkey (name)
        )
      )
    `
    )
    .order("created_at", { ascending: false });
  const demoApptList = pgInList(demoApptIds);
  if (demoApptList) paymentsQuery = paymentsQuery.not("appointment_id", "in", demoApptList);
  const { data: payments } = await paymentsQuery;

  const totals = {
    paid: 0,
    pending: 0,
    overdue: 0,
    total: 0,
  };

  for (const p of payments ?? []) {
    totals.total += p.amount;
    if (p.status === "paid") totals.paid += p.amount;
    else if (p.status === "pending") totals.pending += p.amount;
    else if (p.status === "overdue") totals.overdue += p.amount;
  }

  function fmt(v: number) {
    return v.toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">Financeiro</h1>
        <p className="text-sm text-text-muted mt-1">Cobranças via AbacatePay</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total gerado", value: totals.total, color: "text-text-primary" },
          { label: "Recebido", value: totals.paid, color: "text-brand-teal" },
          { label: "Pendente", value: totals.pending, color: "text-yellow-400" },
          { label: "Vencido", value: totals.overdue, color: "text-orange-400" },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-surface rounded-card border border-[var(--color-border)] p-4"
          >
            <p className="text-xs text-text-muted mb-1">{card.label}</p>
            <p className={`text-xl font-bold ${card.color}`}>
              R$ {fmt(card.value)}
            </p>
          </div>
        ))}
      </div>

      {/* Payments table */}
      {!payments || payments.length === 0 ? (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-12 text-center">
          <p className="text-sm text-text-muted">Nenhuma cobrança registrada.</p>
        </div>
      ) : (
        <div className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                {["Paciente", "Tipo", "Valor", "Status", "Data", ""].map((h) => (
                  <th key={h} className="text-left text-xs text-text-muted font-medium px-5 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {payments.map((payment) => {
                const appt = Array.isArray(payment.appointments) ? payment.appointments[0] : payment.appointments;
                const patient = Array.isArray(appt?.patients) ? appt?.patients[0] : appt?.patients;
                const profile = Array.isArray(patient?.profiles) ? patient?.profiles[0] : patient?.profiles;
                const patientName = profile?.name ?? "—";

                const typeLabel: Record<string, string> = {
                  primeira_consulta: "1ª Consulta",
                  retorno: "Retorno",
                  reagendamento: "Reagendamento",
                };

                return (
                  <tr key={payment.id} className="hover:bg-[var(--material-card)] transition-colors">
                    <td className="px-5 py-3">
                      <p className="text-sm text-text-primary font-medium">{patientName}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm text-text-muted">
                        {typeLabel[appt?.type ?? ""] ?? appt?.type ?? "—"}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm font-semibold text-text-primary">
                        R$ {fmt(payment.amount)}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-badge font-medium ${
                          statusColors[payment.status] ?? "text-text-muted bg-[var(--material-active)]"
                        }`}
                      >
                        {statusLabel[payment.status] ?? payment.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-xs text-text-muted">
                        {payment.paid_at
                          ? new Date(payment.paid_at).toLocaleDateString("pt-BR")
                          : new Date(payment.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      {payment.abacatepay_link && (
                        <a
                          href={payment.abacatepay_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-brand-teal hover:underline"
                        >
                          Ver cobrança
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
