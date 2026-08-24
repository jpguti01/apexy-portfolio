"use client";

import Link from "next/link";

type PatientProfile = { name: string; phone?: string | null } | { name: string; phone?: string | null }[] | null;

type Appointment = {
  id: string;
  type: string;
  status: string;
  notes: string | null;
  created_at: string;
  patients: {
    id: string;
    goal: string | null;
    profiles: PatientProfile;
  } | {
    id: string;
    goal: string | null;
    profiles: PatientProfile;
  }[] | null;
  doctors: {
    profiles: PatientProfile;
  } | {
    profiles: PatientProfile;
  }[] | null;
  payments: { status: string; amount: number; abacatepay_link: string | null }[] | null;
};

type RawLead = {
  id: string;
  goal: string | null;
  created_at: string;
  profiles: PatientProfile;
};

interface Props {
  appointments: Appointment[];
  rawLeads: RawLead[];
}

const COLUMNS = [
  {
    id: "lead",
    label: "Leads",
    color: "#94A3B8",
    description: "Pacientes sem consulta",
  },
  {
    id: "pre_reservado",
    label: "Pré-reservado",
    color: "#FACC15",
    description: "Horário escolhido",
  },
  {
    id: "aguardando_pagamento",
    label: "Aguard. pagamento",
    color: "#FB923C",
    description: "Link enviado",
  },
  {
    id: "confirmed",
    label: "Confirmados",
    color: "#d4f56a",
    description: "Pagamento recebido",
  },
  {
    id: "inactive",
    label: "Inativos",
    color: "#EF4444",
    description: "Cancelados / sem retorno",
  },
] as const;

function getName(profiles: PatientProfile): string {
  if (!profiles) return "—";
  const p = Array.isArray(profiles) ? profiles[0] : profiles;
  return p?.name ?? "—";
}

function getPhone(profiles: PatientProfile): string | null {
  if (!profiles) return null;
  const p = Array.isArray(profiles) ? profiles[0] : profiles;
  return p?.phone ?? null;
}

function getPatientFromAppt(appt: Appointment) {
  const p = Array.isArray(appt.patients) ? appt.patients[0] : appt.patients;
  return p;
}

function getDoctorFromAppt(appt: Appointment) {
  const d = Array.isArray(appt.doctors) ? appt.doctors[0] : appt.doctors;
  return d;
}

const typeLabel: Record<string, string> = {
  primeira_consulta: "1ª Consulta",
  retorno: "Retorno",
  reagendamento: "Reagendamento",
};

export function KanbanBoard({ appointments, rawLeads }: Props) {
  // Build column data
  const columnData: Record<string, React.ReactNode[]> = {
    lead: [],
    pre_reservado: [],
    aguardando_pagamento: [],
    confirmed: [],
    inactive: [],
  };

  // Raw leads → "lead" column
  for (const lead of rawLeads) {
    const name = getName(lead.profiles);
    const phone = getPhone(lead.profiles);
    const initials = name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
    const daysAgo = Math.floor((Date.now() - new Date(lead.created_at).getTime()) / (1000 * 60 * 60 * 24));

    columnData.lead.push(
      <div key={lead.id} className="bg-background rounded-input border border-[var(--color-border)] p-3 space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[var(--material-active)] flex items-center justify-center flex-shrink-0">
            <span className="text-[10px] font-bold text-text-muted">{initials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-text-primary truncate">{name}</p>
            {phone && <p className="text-[10px] text-text-muted">{phone}</p>}
          </div>
        </div>
        {lead.goal && (
          <p className="text-[10px] text-text-muted truncate">{lead.goal}</p>
        )}
        <p className="text-[10px] text-text-muted">Cadastro há {daysAgo === 0 ? "hoje" : `${daysAgo}d`}</p>
      </div>
    );
  }

  // Appointments → respective columns
  for (const appt of appointments) {
    const patient = getPatientFromAppt(appt);
    const doctor = getDoctorFromAppt(appt);
    const name = getName(patient?.profiles ?? null);
    const doctorName = getName(doctor?.profiles ?? null);
    const initials = name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
    const payment = appt.payments?.[0];
    const daysAgo = Math.floor((Date.now() - new Date(appt.created_at).getTime()) / (1000 * 60 * 60 * 24));

    const colId = appt.status === "cancelled" ? "inactive" : appt.status;
    if (!columnData[colId]) continue;

    columnData[colId].push(
      <Link
        key={appt.id}
        href={patient?.id ? `/pacientes/${patient.id}` : "#"}
        className="block bg-background rounded-input border border-[var(--color-border)] p-3 space-y-2 hover:border-[var(--color-border-mid)] transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0">
            <span className="text-[10px] font-bold text-white">{initials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-text-primary truncate">{name}</p>
            <p className="text-[10px] text-text-muted">{doctorName}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[10px] text-text-muted">
            {typeLabel[appt.type] ?? appt.type}
          </span>
          {payment && (
            <span className="text-[10px] font-semibold text-text-primary">
              R$ {payment.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
          )}
        </div>

        <p className="text-[10px] text-text-muted">
          {daysAgo === 0 ? "Hoje" : `${daysAgo}d atrás`}
        </p>

        {payment?.abacatepay_link && appt.status === "aguardando_pagamento" && (
          <a
            href={payment.abacatepay_link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="block text-center text-[10px] text-[#d4f56a] border border-[#d4f56a]/30 rounded py-1 hover:bg-[#d4f56a]/10 transition-colors"
          >
            Ver link de pagamento
          </a>
        )}
      </Link>
    );
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {COLUMNS.map((col) => {
        const cards = columnData[col.id] ?? [];
        return (
          <div key={col.id} className="flex-shrink-0 w-64">
            {/* Column header */}
            <div className="flex items-center gap-2 mb-3">
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: col.color }}
              />
              <p className="text-xs font-semibold text-text-primary">{col.label}</p>
              <span className="ml-auto text-xs text-text-muted bg-[var(--material-active)] rounded-badge px-2 py-0.5">
                {cards.length}
              </span>
            </div>
            <p className="text-[10px] text-text-muted mb-3">{col.description}</p>

            {/* Cards */}
            <div className="space-y-2 min-h-[120px]">
              {cards.length === 0 ? (
                <div className="border border-dashed border-[var(--color-border)] rounded-input p-4 text-center">
                  <p className="text-[10px] text-text-muted">Vazio</p>
                </div>
              ) : (
                cards
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
