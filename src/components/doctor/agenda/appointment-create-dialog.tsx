"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";

export interface AppointmentPatient {
  id: string;
  name: string;
}

export interface AppointmentCreateDraft {
  slotId?: string;
  date?: string;
  time?: string;
  durationMin?: number;
}

export interface AppointmentCreateResult {
  appointmentId: string;
  paymentLink: string | null;
  charged: boolean;
  paymentMethod: PaymentMethod | "none";
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doctorId: string | null;
  patients: AppointmentPatient[];
  todayStr: string;
  initialDraft?: AppointmentCreateDraft | null;
  onCreated?: (result: AppointmentCreateResult) => void;
}

const APPT_TYPES = [
  { value: "primeira_consulta", label: "Primeira consulta" },
  { value: "retorno", label: "Retorno" },
  { value: "reagendamento", label: "Reagendamento" },
] as const;

type ApptType = (typeof APPT_TYPES)[number]["value"];
type PatientMode = "existing" | "new";
type PaymentMethod = "pix" | "card";

interface FormState {
  date: string;
  time: string;
  durationMin: string;
  patientMode: PatientMode;
  patientId: string;
  newName: string;
  newCpf: string;
  newPhone: string;
  type: ApptType;
  notes: string;
  charge: boolean;
  paymentMethod: PaymentMethod;
  amount: string;
}

function normalizeTime(time?: string) {
  if (!time) return "09:00";
  return time.slice(0, 5);
}

function buildForm(
  todayStr: string,
  patients: AppointmentPatient[],
  draft?: AppointmentCreateDraft | null,
): FormState {
  return {
    date: draft?.date ?? todayStr,
    time: normalizeTime(draft?.time),
    durationMin: String(draft?.durationMin ?? 50),
    patientMode: patients.length > 0 ? "existing" : "new",
    patientId: "",
    newName: "",
    newCpf: "",
    newPhone: "",
    type: "primeira_consulta",
    notes: "",
    charge: true,
    paymentMethod: "pix",
    amount: "",
  };
}

function dateLabel(date: string) {
  const parsed = new Date(`${date}T12:00:00`);
  return parsed.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

export function AppointmentCreateDialog({
  open,
  onOpenChange,
  doctorId,
  patients,
  todayStr,
  initialDraft,
  onCreated,
}: Props) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState<FormState>(() => buildForm(todayStr, patients, initialDraft));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title = initialDraft?.slotId ? "Agendar horario livre" : "Nova consulta";
  const subtitle = useMemo(
    () => `${dateLabel(form.date)} as ${form.time}`,
    [form.date, form.time],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setForm(buildForm(todayStr, patients, initialDraft));
    setError(null);
  }, [initialDraft, open, patients, todayStr]);

  useEffect(() => {
    if (!open || !mounted) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mounted, open]);

  useEffect(() => {
    if (!open || !mounted) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) onOpenChange(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [loading, mounted, onOpenChange, open]);

  function close() {
    if (!loading) onOpenChange(false);
  }

  async function createPatientDraft() {
    if (!form.newName.trim() || !form.newCpf.trim() || !form.newPhone.trim()) {
      throw new Error("Preencha nome, CPF e telefone do novo paciente.");
    }

    const response = await fetch("/api/patient-drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.newName.trim(),
        cpf: form.newCpf,
        phone: form.newPhone,
      }),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.patient_id) {
      throw new Error(prettyDraftError(payload?.error) ?? "Falha ao criar paciente.");
    }
    return payload.patient_id as string;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!doctorId) {
      setError("Especialista nao identificado.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const patientId =
        form.patientMode === "new"
          ? await createPatientDraft()
          : form.patientId;

      if (!patientId) {
        throw new Error("Selecione um paciente.");
      }

      const durationMin = Number.parseInt(form.durationMin, 10);
      if (!Number.isFinite(durationMin) || durationMin < 15) {
        throw new Error("Informe uma duracao valida.");
      }

      let charge: { kind: PaymentMethod; amount: number } | { kind: "none" };
      if (form.charge) {
        const amount = Number.parseFloat(form.amount.replace(",", "."));
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Informe um valor valido para a cobranca.");
        }
        if (form.paymentMethod === "card" && amount < 10) {
          throw new Error("Cartao exige valor minimo de R$ 10,00.");
        }
        charge = { kind: form.paymentMethod, amount };
      } else {
        charge = { kind: "none" };
      }

      const response = await fetch("/api/agenda/quick-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slot_id: initialDraft?.slotId,
          patient_id: patientId,
          date: form.date,
          time: form.time,
          duration_min: durationMin,
          type: form.type,
          notes: form.notes.trim() || undefined,
          charge,
        }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.ok) {
        throw new Error(prettyCreateError(payload?.error) ?? "Erro ao criar consulta.");
      }

      onOpenChange(false);
      onCreated?.({
        appointmentId: payload.appointment_id,
        paymentLink: payload.payment_link ?? null,
        charged: payload.mode === "pix" || payload.mode === "card",
        paymentMethod: payload.mode ?? "none",
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro de conexao. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  if (!mounted || !open) return null;

  const dialog = (
    <div
      className="fixed inset-0 z-[120] isolate flex items-center justify-center p-4"
      data-design="2.0"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Fechar agendamento"
        className="absolute inset-0 bg-black/72 backdrop-blur-md"
        onClick={close}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="appointment-create-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-card border border-[var(--color-border-mid)] bg-[var(--color-bg)] text-text-primary shadow-[0_34px_120px_rgba(0,0,0,0.72)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--material-card)] px-5 py-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-primary">
              <CalendarPlus className="size-3.5" />
              Agenda
            </p>
            <h2 id="appointment-create-title" className="mt-1 font-syne text-xl font-bold">
              {title}
            </h2>
            <p className="mt-1 text-sm text-text-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--material-control)] text-text-muted transition-colors hover:text-text-primary"
            aria-label="Fechar"
          >
            <X className="size-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="min-h-0 overflow-y-auto px-5 py-5">
          <div className="space-y-5">
            <Section title="Data e horario">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Data">
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={form.date}
                    disabled={Boolean(initialDraft?.slotId)}
                    onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
                    className={inputCls}
                  />
                </Field>
                <Field label="Horario">
                  <input
                    type="time"
                    required
                    value={form.time}
                    disabled={Boolean(initialDraft?.slotId)}
                    onChange={(event) => setForm((prev) => ({ ...prev, time: event.target.value }))}
                    className={inputCls}
                  />
                </Field>
                <Field label="Duracao">
                  <input
                    type="number"
                    min="15"
                    max="240"
                    step="5"
                    required
                    value={form.durationMin}
                    disabled={Boolean(initialDraft?.slotId)}
                    onChange={(event) => setForm((prev) => ({ ...prev, durationMin: event.target.value }))}
                    className={inputCls}
                  />
                </Field>
              </div>
            </Section>

            <Section title="Paciente">
              <div className="mb-3 inline-flex rounded-input border border-[var(--color-border)] bg-[var(--material-control)] p-0.5">
                <ModeTab
                  active={form.patientMode === "existing"}
                  disabled={patients.length === 0}
                  onClick={() => setForm((prev) => ({ ...prev, patientMode: "existing" }))}
                >
                  Existente
                </ModeTab>
                <ModeTab
                  active={form.patientMode === "new"}
                  onClick={() => setForm((prev) => ({ ...prev, patientMode: "new" }))}
                >
                  Novo
                </ModeTab>
              </div>

              {form.patientMode === "existing" ? (
                <select
                  required
                  value={form.patientId}
                  onChange={(event) => setForm((prev) => ({ ...prev, patientId: event.target.value }))}
                  className={inputCls}
                >
                  <option value="">Selecionar paciente...</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-3">
                  <Field label="Nome completo">
                    <input
                      type="text"
                      required
                      placeholder="Ex: Ana Carolina Pereira"
                      value={form.newName}
                      onChange={(event) => setForm((prev) => ({ ...prev, newName: event.target.value }))}
                      className={inputCls}
                    />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="CPF">
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        value={form.newCpf}
                        onChange={(event) => setForm((prev) => ({ ...prev, newCpf: event.target.value }))}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Telefone">
                      <input
                        type="tel"
                        required
                        inputMode="tel"
                        placeholder="(11) 99999-9999"
                        value={form.newPhone}
                        onChange={(event) => setForm((prev) => ({ ...prev, newPhone: event.target.value }))}
                        className={inputCls}
                      />
                    </Field>
                  </div>
                  <p className="flex items-center gap-1.5 text-[11px] text-text-muted">
                    <UserPlus className="size-3.5 text-brand-primary" />
                    O paciente entra como rascunho e recebe convite para concluir o acesso.
                  </p>
                </div>
              )}
            </Section>

            <Section title="Consulta">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Tipo">
                  <select
                    value={form.type}
                    onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value as ApptType }))}
                    className={inputCls}
                  >
                    {APPT_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Valor">
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="0,00"
                    required={form.charge}
                    disabled={!form.charge}
                    value={form.amount}
                    onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="mt-3 rounded-card border border-[var(--color-border)] bg-[var(--material-control)] p-3">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={form.charge}
                    onChange={(event) => setForm((prev) => ({ ...prev, charge: event.target.checked }))}
                    className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                      <CreditCard className="size-4 text-brand-primary" />
                      Gerar cobranca online
                    </span>
                    <span className="mt-1 block text-xs text-text-muted">
                      Com cobranca, a consulta fica aguardando pagamento. Sem cobranca, ela entra confirmada.
                    </span>
                  </span>
                </label>

                {form.charge && (
                  <div className="mt-3 space-y-3 border-t border-[var(--color-border)] pt-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <PaymentOption
                        active={form.paymentMethod === "pix"}
                        icon={<QrCode className="size-4" />}
                        title="PIX"
                        detail="QR Code e copia-e-cola"
                        onClick={() => setForm((prev) => ({ ...prev, paymentMethod: "pix" }))}
                      />
                      <PaymentOption
                        active={form.paymentMethod === "card"}
                        icon={<CreditCard className="size-4" />}
                        title="Cartao"
                        detail="Checkout seguro em credito"
                        onClick={() => setForm((prev) => ({ ...prev, paymentMethod: "card" }))}
                      />
                    </div>

                    {form.paymentMethod === "card" ? (
                      <div className="rounded-input border border-brand-primary-soft-20 bg-brand-primary-soft-10 p-3">
                        <p className="flex items-center gap-2 text-xs font-semibold text-text-primary">
                          <ShieldCheck className="size-4 text-brand-primary" />
                          Checkout seguro com dados do cartao fora da Apexy.
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {["Visa", "Mastercard", "Elo", "Amex", "Hipercard"].map((brand) => (
                            <span
                              key={brand}
                              className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg2)] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-text-muted"
                            >
                              {brand}
                            </span>
                          ))}
                        </div>
                        <p className="mt-2 text-[11px] text-text-muted">
                          Permite ate 6x quando o valor comportar parcelas minimas de R$ 10,00.
                        </p>
                      </div>
                    ) : (
                      <p className="rounded-input border border-brand-primary-soft-20 bg-brand-primary-soft-10 px-3 py-2 text-[11px] text-text-muted">
                        PIX segue como padrao para confirmacao rapida e baixa friccao.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </Section>

            <Section title="Observacoes">
              <textarea
                rows={3}
                placeholder="Ex: retorno pos-avaliacao, queixa principal, orientacao antes da chamada..."
                value={form.notes}
                onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
                className={`${inputCls} resize-none`}
              />
            </Section>

            {error && (
              <p className="rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </p>
            )}
          </div>

          <footer className="sticky bottom-0 -mx-5 mt-5 flex gap-3 border-t border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-4">
            <button
              type="button"
              onClick={close}
              disabled={loading}
              className="flex-1 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-4 py-2.5 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-input bg-brand-primary px-4 py-2.5 text-sm font-bold text-on-primary shadow-[var(--shadow-btn-primary)] transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Criando
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  {getSubmitLabel(form.charge, form.paymentMethod)}
                </>
              )}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );

  return createPortal(dialog, document.body);
}

const inputCls =
  "w-full rounded-input border border-[var(--color-border)] bg-[var(--color-bg2)] px-3 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted/55 focus:border-brand-primary-soft-30 disabled:cursor-not-allowed disabled:opacity-65";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted">
        {title}
      </p>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-text-muted">{label}</span>
      {children}
    </label>
  );
}

function PaymentOption({
  active,
  icon,
  title,
  detail,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "rounded-input border px-3 py-2 text-left transition-all",
        active
          ? "border-brand-primary bg-brand-primary-soft-10 text-text-primary shadow-[0_0_0_1px_rgb(var(--color-primary-rgb)/0.2)]"
          : "border-[var(--color-border)] bg-[var(--color-bg2)] text-text-muted hover:border-[var(--color-border-mid)] hover:text-text-primary",
      ].join(" ")}
    >
      <span className="flex items-center gap-2 text-sm font-semibold">
        <span className={active ? "text-brand-primary" : "text-text-muted"}>{icon}</span>
        {title}
      </span>
      <span className="mt-1 block text-[11px]">{detail}</span>
    </button>
  );
}

function getSubmitLabel(charge: boolean, paymentMethod: PaymentMethod) {
  if (!charge) return "Criar consulta";
  return paymentMethod === "card" ? "Criar e cobrar no cartao" : "Criar e cobrar no PIX";
}

function ModeTab({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-[calc(var(--radius-input)-2px)] px-3 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
        active
          ? "bg-brand-primary text-on-primary"
          : "text-text-muted hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}

function prettyDraftError(code?: string): string | null {
  switch (code) {
    case "cpf_invalid":
      return "CPF invalido.";
    case "cpf_already_active":
      return "Ja existe paciente ativo com este CPF.";
    case "cpf_drafted_by_other":
      return "Este CPF ja tem um rascunho de outro especialista.";
    case "need_invite_channel":
      return "Informe telefone ou e-mail para o convite.";
    case "quota_exceeded":
      return "Cota diaria de cadastros atingida.";
    case "doctor_not_found":
      return "Perfil de especialista nao localizado.";
    default:
      return code ?? null;
  }
}

function prettyCreateError(code?: string): string | null {
  switch (code) {
    case "slot_not_found":
      return "Horario nao encontrado ou nao pertence ao especialista.";
    case "slot_already_booked":
    case "Slot already booked":
      return "Este horario acabou de ser reservado. Escolha outro horario.";
    case "slot_create_failed":
      return "Nao foi possivel criar o horario.";
    case "slot_claim_failed":
      return "Nao foi possivel reservar este horario.";
    case "doctor_not_found":
      return "Perfil de especialista nao localizado.";
    default:
      return code ?? null;
  }
}
